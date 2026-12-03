import type { Chunk } from "@/lib/chat/knowledge";

/**
 * Lexical retrieval (BM25) over the knowledge base.
 *
 * The corpus is ~5k words (a few dozen chunks), so an in-memory index is
 * enough and needs no vector database or embedding model at runtime. The
 * full pgvector pipeline still lives in services/ai-service.
 */

const K1 = 1.2;
const B = 0.75;

const STOPWORDS = new Set(
  (
    "a an and are as at be but by can could did do does for from had has have he her " +
    "him his how i if in into is it its me my of on or our she so that the their them " +
    "then there these they this to was we were what when where which who whom why will " +
    "with would you your about tell know any some more much also diego diego's raudales"
  ).split(" "),
);

export type SearchIndex = {
  chunks: Chunk[];
  termFrequencies: Map<string, number>[];
  lengths: number[];
  documentFrequency: Map<string, number>;
  averageLength: number;
};

export type ScoredChunk = Chunk & { score: number };

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}+#]+/u)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

export function buildIndex(chunks: Chunk[]): SearchIndex {
  const termFrequencies: Map<string, number>[] = [];
  const lengths: number[] = [];
  const documentFrequency = new Map<string, number>();

  for (const chunk of chunks) {
    const tokens = tokenize(chunk.text);
    const frequencies = new Map<string, number>();
    for (const token of tokens) {
      frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
    }
    for (const term of frequencies.keys()) {
      documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
    }
    termFrequencies.push(frequencies);
    lengths.push(tokens.length);
  }

  const averageLength = lengths.reduce((sum, length) => sum + length, 0) / Math.max(lengths.length, 1);
  return { chunks, termFrequencies, lengths, documentFrequency, averageLength };
}

export function search(index: SearchIndex, query: string, k = 4): ScoredChunk[] {
  const terms = [...new Set(tokenize(query))];
  const total = index.chunks.length;

  return index.chunks
    .map((chunk, i) => {
      let score = 0;
      for (const term of terms) {
        const frequency = index.termFrequencies[i].get(term);
        if (!frequency) continue;
        const df = index.documentFrequency.get(term) ?? 0;
        const idf = Math.log(1 + (total - df + 0.5) / (df + 0.5));
        const norm = K1 * (1 - B + (B * index.lengths[i]) / index.averageLength);
        score += (idf * frequency * (K1 + 1)) / (frequency + norm);
      }
      return { ...chunk, score };
    })
    .filter((chunk) => chunk.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/**
 * Context for one question: the profile chunk (resume header + summary) is
 * always included so broad questions ("who is he?", "where does he work?")
 * are grounded, followed by the best BM25 matches.
 */
export function retrieveContext(index: SearchIndex, query: string, k = 4): ScoredChunk[] {
  const profile = index.chunks.find((chunk) => chunk.source === "resume.txt" && chunk.index === 0);
  if (!profile) return search(index, query, k);

  const matches = search(index, query, k + 1).filter(
    (chunk) => !(chunk.source === profile.source && chunk.index === profile.index),
  );
  return [{ ...profile, score: 0 }, ...matches.slice(0, k)];
}
