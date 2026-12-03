/**
 * POST /ai/chat: the portfolio assistant, served by Next.js itself.
 *
 * Retrieves the most relevant passages from data/knowledge (BM25, in
 * memory), then streams an answer from Groq. Chat history is sent by the
 * browser, so no Redis or database is needed.
 *
 * Request:  { message: string, history?: { role, content }[] }
 * Response: text/plain stream; X-Citations header with the sources used.
 * Errors:   JSON { detail } with 400, 429, 502 or 503.
 */
import { DEFAULT_GROQ_MODEL, openGroqStream, readTextDeltas, UpstreamError } from "@/lib/chat/groq";
import { getKnowledgeIndex } from "@/lib/chat/knowledge";
import {
  buildMessages,
  MAX_MESSAGE_CHARS,
  retrievalQuery,
  sanitizeHistory,
} from "@/lib/chat/prompt";
import { RateLimiter } from "@/lib/chat/rateLimit";
import { retrieveContext } from "@/lib/chat/retrieval";

const limiter = new RateLimiter(10, 60_000);

const INTERRUPTED = "\n\n_The answer was interrupted. Please try again._";

function error(status: number, detail: string): Response {
  return Response.json({ detail }, { status });
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

/** JSON with non-ASCII escaped, so it is a valid HTTP header value. */
function asciiJson(value: unknown): string {
  return JSON.stringify(value).replace(
    /[\u007f-￿]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return error(503, "The assistant is not configured right now. Please use the Contact page.");
  }

  if (!limiter.allow(clientKey(request))) {
    return error(429, "You're asking quickly! Please wait a minute and try again.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error(400, "Request body must be JSON.");
  }

  const raw = (body ?? {}) as { message?: unknown; history?: unknown };
  const message = typeof raw.message === "string" ? raw.message.trim() : "";
  if (!message) {
    return error(400, "Please type a question.");
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return error(400, `Please keep questions under ${MAX_MESSAGE_CHARS} characters.`);
  }
  const history = sanitizeHistory(raw.history);

  const index = await getKnowledgeIndex();
  const context = retrieveContext(index, retrievalQuery(history, message));

  let upstream: ReadableStream<Uint8Array>;
  try {
    upstream = await openGroqStream(buildMessages(context, history, message), {
      apiKey,
      model: process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL,
      signal: request.signal,
    });
  } catch (cause) {
    if (cause instanceof UpstreamError && cause.status === 429) {
      return error(503, "The assistant is very popular right now. Please try again in a minute.");
    }
    console.error("chat: upstream request failed", cause instanceof UpstreamError ? cause.status : cause);
    return error(502, "The assistant is unavailable right now. Please try again later.");
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const text of readTextDeltas(upstream)) {
          controller.enqueue(encoder.encode(text));
        }
      } catch (cause) {
        console.error("chat: stream interrupted", cause);
        controller.enqueue(encoder.encode(INTERRUPTED));
      } finally {
        controller.close();
      }
    },
  });

  const citations = context.map((chunk) => ({
    source: chunk.source,
    chunk_text: chunk.text.slice(0, 160),
    score: Number(chunk.score.toFixed(3)),
  }));

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Citations": asciiJson(citations),
    },
  });
}
