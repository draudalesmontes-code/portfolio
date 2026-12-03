// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { chunkText, KNOWLEDGE_SOURCES, loadChunks } from "@/lib/chat/knowledge";
import { buildIndex, retrieveContext, search, tokenize } from "@/lib/chat/retrieval";

const knowledgeDir = path.join(__dirname, "../../../data/knowledge");

describe("chunkText", () => {
  test("splits into overlapping windows that cover every word", () => {
    const words = Array.from({ length: 450 }, (_, i) => `w${i}`);
    const chunks = chunkText(words.join(" "), 200, 50);

    expect(chunks).toHaveLength(3);
    expect(chunks[0].split(" ")[0]).toBe("w0");
    expect(chunks[1].split(" ")[0]).toBe("w150");
    expect(chunks.at(-1)?.split(" ").at(-1)).toBe("w449");
  });

  test("does not emit a trailing chunk that is only overlap", () => {
    const words = Array.from({ length: 200 }, (_, i) => `w${i}`);
    expect(chunkText(words.join(" "), 200, 50)).toHaveLength(1);
  });
});

describe("tokenize", () => {
  test("lowercases, drops stopwords and keeps C++ style tokens", () => {
    expect(tokenize("What does Diego know about C++ and Kubernetes?")).toEqual([
      "c++",
      "kubernetes",
    ]);
  });
});

describe("retrieval over the real knowledge base", () => {
  test("loads every source file", async () => {
    const chunks = await loadChunks(knowledgeDir);
    expect(new Set(chunks.map((c) => c.source))).toEqual(new Set(KNOWLEDGE_SOURCES));
  });

  test("finds the Fever experience", async () => {
    const index = buildIndex(await loadChunks(knowledgeDir));
    const [top] = search(index, "What did he build at Fever with Django?");
    expect(top.source).toBe("resume.txt");
    expect(top.text).toContain("Fever");
  });

  test("finds the QOI codec project", async () => {
    const index = buildIndex(await loadChunks(knowledgeDir));
    const results = search(index, "QOI codec CUDA OpenMP speedup");
    expect(results[0].text).toMatch(/QOI/);
  });

  test("always leads with the profile chunk and never repeats it", async () => {
    const index = buildIndex(await loadChunks(knowledgeDir));
    const context = retrieveContext(index, "Madrid software engineer summary", 4);

    expect(context[0]).toMatchObject({ source: "resume.txt", index: 0 });
    const keys = context.map((c) => `${c.source}:${c.index}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(context.length).toBeLessThanOrEqual(5);
  });

  test("still returns the profile when nothing matches", async () => {
    const index = buildIndex(await loadChunks(knowledgeDir));
    expect(retrieveContext(index, "zzzz qqqq")).toHaveLength(1);
  });
});

describe("knowledge base copies", () => {
  test.each(KNOWLEDGE_SOURCES)("%s matches services/ai-service/data", async (source) => {
    const frontendCopy = await readFile(path.join(knowledgeDir, source), "utf-8");
    const serviceCopy = await readFile(
      path.join(__dirname, "../../../../services/ai-service/data", source),
      "utf-8",
    );
    expect(frontendCopy).toBe(serviceCopy);
  });
});
