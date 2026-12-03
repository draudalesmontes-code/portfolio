/**
 * Minimal streaming client for Groq's OpenAI-compatible chat API.
 * Uses fetch directly so there is no SDK to keep in step with Groq.
 */

export const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
// Groq retired llama-3.1-8b-instant from free accounts on 2026-08-16 and
// lists this as the replacement. Override with GROQ_MODEL.
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";

export type ChatRole = "system" | "user" | "assistant";
export type ChatMessage = { role: ChatRole; content: string };

export class UpstreamError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "UpstreamError";
  }
}

type GroqOptions = {
  apiKey: string;
  model?: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
};

/**
 * Sends the request and checks the status before any text is streamed, so
 * failures can become proper HTTP errors. Returns the SSE body.
 */
export async function openGroqStream(
  messages: ChatMessage[],
  { apiKey, model = DEFAULT_GROQ_MODEL, fetchImpl = fetch, signal }: GroqOptions,
): Promise<ReadableStream<Uint8Array>> {
  const response = await fetchImpl(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, messages, stream: true }),
    signal,
  });

  if (!response.ok || !response.body) {
    // Never echo the upstream body: it can contain account details.
    throw new UpstreamError(response.status, `Groq request failed with status ${response.status}`);
  }
  return response.body;
}

type StreamChunk = {
  choices?: { delta?: { content?: string | null } }[];
};

/**
 * Yields answer text from an OpenAI-style SSE stream. Reasoning deltas and
 * keep-alive comments are skipped; events may be split across reads.
 */
export async function* readTextDeltas(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = done ? "" : (lines.pop() ?? "");

      for (const raw of lines) {
        const line = raw.trim();
        if (!line.startsWith("data:")) continue;

        const data = line.slice(5).trim();
        if (data === "[DONE]") return;

        let parsed: StreamChunk;
        try {
          parsed = JSON.parse(data) as StreamChunk;
        } catch {
          continue;
        }
        const text = parsed.choices?.[0]?.delta?.content;
        if (text) yield text;
      }

      if (done) return;
    }
  } finally {
    reader.releaseLock();
  }
}
