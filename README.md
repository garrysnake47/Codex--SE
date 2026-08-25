# FinSight

A simple, long-term Indian stock research dashboard built with Next.js, TypeScript, Tailwind CSS, shadcn-style UI primitives, Recharts, and the official Upstox API.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Paste an Upstox daily developer access token or one-year Analytics Token, or choose **Explore with demo data** to review the dashboard without credentials.

## Token handling

- The browser sends the token once in a POST request body.
- The server validates it against a read-only Upstox market-quote endpoint, which supports both daily access tokens and Analytics Tokens without requiring a whitelisted static IP.
- The token is held only in an in-memory server map, referenced by an HTTP-only, same-site session cookie.
- API responses never include the token, and the application does not log it.
- Disconnecting deletes the server session. Restarting the server clears all sessions.

This is research assistance, not financial advice. No trading features are included.

## AI stock assessment

The stock route can optionally send a compact, server-built research packet to Groq's hosted Responses API. The packet contains calculated price signals, recent daily candles, fundamentals, ownership data, peers, and the news returned for the selected stock. Structured output is used to populate the existing verdict, decision, entry-plan, positives, risks, and monitoring cards, plus directional outlook and news-assessment cards.

Create `.env.local` and add:

```bash
AI_PROVIDER=groq
GROQ_API_KEY=your_server_side_groq_key
GROQ_MODEL=openai/gpt-oss-120b
```

`GROQ_API_KEY` is read only inside the server route. Do not prefix it with `NEXT_PUBLIC_` or send it to the browser. If the key is absent or the model call fails, the application keeps working and displays the deterministic rules-based report. Set `AI_PROVIDER=openai` to use the optional OpenAI variables from `.env.example` instead.

The AI outlook is a synthesis of available evidence, not a trained statistical probability, guaranteed target price, or personalised financial advice.
