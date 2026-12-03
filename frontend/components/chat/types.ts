export interface Citation {
    source: string
    chunk_text: string
    // pgvector distance (Python service) or BM25 score (Next.js route).
    distance?: number
    score?: number
}

export interface Message {
    role: "user" | "assistant"
    content: string
    citations?: Citation[]
}
