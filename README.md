# QuoteFlow AI — Frontend

Web app for QuoteFlow AI (B2B RFQ → quote workflow). Sign in, paste a customer's RFQ and get the items, quantities and delivery details as structured data to review.

**Stack:** Node 22 · Next.js 16 · React 19 · Tailwind CSS 4 · Supabase Auth

The API, database and all AI calls live in [QouteFlow-AI-backend](https://github.com/sudhanshu30602/QouteFlow-AI-backend).

## Setup
Start the backend first (`http://127.0.0.1:4000`), then:

```bash
nvm use                      # Node 22
npm install
cp .env.example .env.local   # fill in the Supabase URL and publishable key
npm run dev                  # http://localhost:3000
```

## How it fits together
- The browser talks only to Next.js. Server Components and Server Actions call the backend with the user's Supabase token (`lib/api/client.ts`).
- `proxy.ts` refreshes the session and redirects between sign-in and the app. It is for navigation only: the backend enforces access.
- `features/` holds code by business feature, `app/` the routes, `components/ui/` shared components.

Progress and decisions: [PROGRESS.md](PROGRESS.md).
