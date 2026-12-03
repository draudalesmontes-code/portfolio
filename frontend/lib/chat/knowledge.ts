import { readFile } from "node:fs/promises";
import path from "node:path";
import { buildIndex, type SearchIndex } from "@/lib/chat/retrieval";

/**
 * The knowledge base the assistant answers from. These files are copies of
 * services/ai-service/data (a test keeps them in sync) and are shipped with
 * the route via outputFileTracingIncludes in next.config.mjs.
 */
export const KNOWLEDGE_DIR = path.join(process.cwd(), "data", "knowledge");

export const KNOWLEDGE_SOURCES = ["resume.txt", "projects.txt", "about.txt"] as const;

export type Chunk = {
  source: string;
  index: number;
  text: string;
};

/**
 * Word-window chunking with overlap, like the Python service's chunker.
 * Smaller windows keep each request well inside free-tier token limits.
 */
export function chunkText(text: string, chunkSize = 200, overlap = 50): string[] {
  if (overlap >= chunkSize) throw new Error("overlap must be smaller than chunkSize");

  const words = text.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  for (let start = 0; start < words.length; start += chunkSize - overlap) {
    chunks.push(words.slice(start, start + chunkSize).join(" "));
    if (start + chunkSize >= words.length) break;
  }
  return chunks;
}

export async function loadChunks(dir: string = KNOWLEDGE_DIR): Promise<Chunk[]> {
  const documents = await Promise.all(
    KNOWLEDGE_SOURCES.map(async (source) => ({
      source,
      text: await readFile(path.join(dir, source), "utf-8"),
    })),
  );

  return documents.flatMap(({ source, text }) =>
    chunkText(text).map((chunk, index) => ({ source, index, text: chunk })),
  );
}

// Built once per server instance, then reused across requests.
let cachedIndex: Promise<SearchIndex> | null = null;

export function getKnowledgeIndex(): Promise<SearchIndex> {
  cachedIndex ??= loadChunks()
    .then(buildIndex)
    .catch((error: unknown) => {
      cachedIndex = null; // retry on the next request
      throw error;
    });
  return cachedIndex;
}
