// @vitest-environment node
import { describe, expect, test, vi } from "vitest";
import {
  DEFAULT_GROQ_MODEL,
  GROQ_URL,
  openGroqStream,
  readTextDeltas,
  UpstreamError,
} from "@/lib/chat/groq";
import { RateLimiter } from "@/lib/chat/rateLimit";

function streamOf(parts: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const part of parts) controller.enqueue(encoder.encode(part));
      controller.close();
    },
  });
}

async function collect(body: ReadableStream<Uint8Array>): Promise<string> {
  let text = "";
  for await (const delta of readTextDeltas(body)) text += delta;
  return text;
}

const event = (payload: unknown) => `data: ${JSON.stringify(payload)}\n\n`;

describe("readTextDeltas", () => {
  test("joins content deltas and stops at [DONE]", async () => {
    const body = streamOf([
      event({ choices: [{ delta: { role: "assistant" } }] }),
      event({ choices: [{ delta: { content: "Hola" } }] }),
      event({ choices: [{ delta: { content: ", mundo" } }] }),
      "data: [DONE]\n\n",
      event({ choices: [{ delta: { content: "ignored" } }] }),
    ]);
    expect(await collect(body)).toBe("Hola, mundo");
  });

  test("handles events split across reads and multi-byte characters", async () => {
    const full = event({ choices: [{ delta: { content: "Diseñó ✓" } }] });
    const bytes = new TextEncoder().encode(full);
    const cut = bytes.indexOf(0xc3) + 1; // split inside "ñ"
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, cut));
        controller.enqueue(bytes.slice(cut));
        controller.close();
      },
    });
    expect(await collect(body)).toBe("Diseñó ✓");
  });

  test("skips reasoning deltas, comments and malformed lines", async () => {
    const body = streamOf([
      ": keep-alive\n\n",
      event({ choices: [{ delta: { reasoning: "thinking..." } }] }),
      "data: {not json}\n\n",
      event({ choices: [{ delta: { content: "Answer" } }] }),
    ]);
    expect(await collect(body)).toBe("Answer");
  });
});

describe("openGroqStream", () => {
  test("posts an OpenAI-style streaming request with the default model", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(streamOf([]), { status: 200 }));

    await openGroqStream([{ role: "user", content: "hi" }], { apiKey: "k", fetchImpl });

    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(GROQ_URL);
    expect(init.headers.Authorization).toBe("Bearer k");
    expect(JSON.parse(init.body)).toEqual({
      model: DEFAULT_GROQ_MODEL,
      messages: [{ role: "user", content: "hi" }],
      stream: true,
    });
  });

  test("throws UpstreamError with the status and without the upstream body", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("secret account details", { status: 429 }));

    const failure = openGroqStream([], { apiKey: "k", fetchImpl });
    await expect(failure).rejects.toBeInstanceOf(UpstreamError);
    await expect(failure).rejects.toMatchObject({ status: 429 });
    await expect(failure).rejects.not.toThrow(/secret/);
  });
});

describe("RateLimiter", () => {
  test("allows up to the limit per key within the window", () => {
    let now = 0;
    const limiter = new RateLimiter(2, 1000, () => now);

    expect(limiter.allow("a")).toBe(true);
    expect(limiter.allow("a")).toBe(true);
    expect(limiter.allow("a")).toBe(false);
    expect(limiter.allow("b")).toBe(true);

    now = 1000;
    expect(limiter.allow("a")).toBe(true);
  });
});
