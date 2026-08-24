# Nivesh Lens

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
