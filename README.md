# Indi Kundli

A Vedic-astrology reading app with the poetic, intimate tone of Co-Star,
reskinned with Indian motifs. Users create a profile (username + PIN), get
their birth chart computed from the Prokerala Astrology API, receive a daily
mood quote, and — when a local worker is running — can chat live with an
astrology persona backed by a local LLM.

## Architecture

The system has three parts:

1. **Next.js app** (this repo, deployed to Vercel) — profiles, auth, chart
   fetch/cache, daily-quote serving, and the chat session-control API. All
   state lives in **Upstash Redis**.
2. **Local worker** (`worker/index.mjs`, runs on a laptop — _not_ deployed) —
   writes a heartbeat to Redis, generates daily quotes, and processes the live
   chat queue by calling a local **Ollama** model. See below.
3. **Ollama** (local) — serves the LLM (`qwen3:8b` by default) the worker
   talks to.

The website never talks to Ollama directly; it pushes chat messages onto a
Redis queue and polls for the worker's replies. Live chat only turns on when
both the laptop worker is alive (`laptop:heartbeat` present) and a session is
active.

## Environment variables

Copy `.env.example` to `.env.local` and fill in the values. **Never commit
`.env.local`** — it is gitignored.

### Required by the deployed app (set these in Vercel)

| Variable | Description |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL (from the Upstash console) |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token |
| `PROKERALA_CLIENT_ID` | Prokerala API OAuth client ID (for birth-chart computation) |
| `PROKERALA_CLIENT_SECRET` | Prokerala API OAuth client secret |

### Required by the local worker (`worker/index.mjs`)

The worker also needs `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`
(the same Redis instance the app uses). It reads them from `.env.local` at the
repo root automatically, or from the shell environment.

| Variable | Default | Description |
| --- | --- | --- |
| `OLLAMA_URL` | `http://localhost:11434` | Local Ollama server URL |
| `OLLAMA_MODEL` | `qwen3:8b` | Ollama model to use for chat + quotes |

### Optional overrides

| Variable | Default | Description |
| --- | --- | --- |
| `PROKERALA_TOKEN_URL` | `https://api.prokerala.com/token` | Prokerala OAuth token endpoint |
| `PROKERALA_API_BASE` | `https://api.prokerala.com/v2` | Prokerala API base URL |

### Only for the one-off preset-quote generator (`scripts/generate-presets.mjs`)

| Variable | Description |
| --- | --- |
| `ANTHROPIC_API_KEY` | Anthropic API key. Only needed if you re-run `npm run generate-presets`; the deployed app does not use it. |

## Getting started (local development)

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To run the background worker (needs Ollama running locally):

```bash
node worker/index.mjs
```

## Deploying to Vercel

1. Push this repo to GitHub.
2. In the Vercel dashboard: **Import Project** → select the repo.
3. Under **Settings → Environment Variables**, add the four required app
   variables listed above (Upstash URL/token, Prokerala ID/secret).
4. Deploy. You get a free `*.vercel.app` URL that auto-redeploys on every push
   to `main`.

The live-chat and daily-quote features additionally require the local worker
(and Ollama) to be running on a laptop pointed at the same Upstash Redis
instance — those are not part of the Vercel deployment.
