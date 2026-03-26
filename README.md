# Luật Đất Đai Việt Nam — Knowledge Base

RAG-powered knowledge base for Vietnamese land law with web dashboard and Telegram bot.

## Setup

```bash
cp .env.example .env
# Fill in ANTHROPIC_API_KEY, TELEGRAM_BOT_TOKEN, optionally VOYAGE_API_KEY
npm install
```

## Workflow

### 1. Crawl legal documents
```bash
npm run crawl              # All sources
npm run crawl thuvienphapluat  # Single source
```

### 2. Generate embeddings
```bash
npm run embed
```

### 3. Test Q&A from CLI
```bash
node scripts/query.js "Thời hạn sử dụng đất ở là bao lâu?"
```

### 4. Start Telegram bot
```bash
npm run bot
```

### 5. Start dashboard
```bash
cd dashboard && npm run dev   # http://localhost:3030
```

## Architecture

```
src/crawler/     — Web scrapers (thuvienphapluat, luatvietnam)
src/db/          — SQLite: documents, chunks, FTS5, crawl log
src/embeddings/  — Chunker + Voyage/TF-IDF embedder
src/rag/         — Retriever + Claude API + prompt
src/bot/         — Telegram long-polling bot
dashboard/       — Next.js 15 web UI
scripts/         — CLI tools
data/            — SQLite database (gitignored)
```

## Telegram Commands

| Command | Description |
|---------|-------------|
| `/hoi [câu hỏi]` | Hỏi đáp AI về luật đất đai |
| `/tim [từ khóa]` | Tìm kiếm văn bản |
| `/vanban [số hiệu]` | Tra cứu theo số văn bản |
| `/moinhat` | 5 văn bản mới nhất |
| `/thongke` | Thống kê database |

## Environment Variables

| Var | Required | Description |
|-----|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | Claude API key |
| `TELEGRAM_BOT_TOKEN` | For bot | From @BotFather |
| `VOYAGE_API_KEY` | Optional | Better embeddings (falls back to TF-IDF) |
| `CRAWL_DELAY_MS` | No | Delay between requests (default: 2000) |
| `CRAWL_MAX_PAGES` | No | Max listing pages per source (default: 50) |
| `EMBEDDING_PROVIDER` | No | `voyage` or `tfidf` (default: voyage) |
