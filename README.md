# Diego's Portfolio Platform

Not a normal portfolio site — a small **distributed system** that doubles as a live demo of the
skills it describes (TypeScript, Java/Spring Boot, Python, Postgres, Docker, Kubernetes, AWS, and
applied AI/LLM work).

## What it does
- **Project showcase** — each project with description, tech stack, links, write-up.
- **"Ask Me Anything" AI bot**: a RAG chatbot grounded on Diego's resume & projects, so visitors
  can ask questions and get sourced answers with **zero setup**.
- **Mini-games**: play tic-tac-toe and Connect-4 against a minimax opponent, in the browser.
- **Contact**: email, phone, links, and the CV in English and Spanish.

## Two ways it runs

| | Live site | Full architecture (local / Kubernetes) |
|---|---|---|
| Runs | Next.js only (e.g. Vercel free tier) | Docker Compose: Next.js + Spring Boot + FastAPI + Postgres/pgvector + Redis |
| AI bot | `frontend/app/ai/chat/route.ts`: in-memory BM25 retrieval over `frontend/data/knowledge`, streamed by Groq | `services/ai-service`: embeddings + pgvector search, Redis sessions |
| Games | Engines in `frontend/lib` (TypeScript port of the Java engines) | Spring Boot engines, sessions and stats in Postgres |
| Accounts | None, no tracking | JWT auth, feedback, game stats |

Why: see decision #15 in the [decisions log](docs/05-decisions.md).

## Planning docs (read in order)
1. [Architecture](docs/01-architecture.md)
2. [Tech stack](docs/02-tech-stack.md)
3. [Repo skeleton](docs/03-skeleton.md)
4. [Sprint plan](docs/04-sprint-plan.md)
5. [Decisions log](docs/05-decisions.md)

> Database table design is intentionally deferred — see the "Data" section in the architecture doc
> for the entity list we'll flesh out together.

## Production deployment

### Live site (free)

Deploy the `frontend/` folder as a Next.js app (on Vercel: set **Root Directory** to `frontend`).
Environment variables:

| Variable | Required | Purpose |
|---|---|---|
| `GROQ_API_KEY` | yes | Free key from console.groq.com; used only on the server |
| `GROQ_MODEL` | no | Defaults to `openai/gpt-oss-20b`; set it if Groq retires that model |

When you change `services/ai-service/data/*.txt`, copy the files to `frontend/data/knowledge/`
too (a test fails if the copies differ).

### Full stack on a VPS

For the single-VPS deployment of every service with automatic HTTPS, persistent data and backups,
see [infra/vps/README.md](infra/vps/README.md).
