# Christmas Express

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and configure the server-side values you use.
3. Run `npm run dev`.

## Deploy to Vercel

Connect this repository to Vercel with the project root as the root directory. Vercel builds the Vite frontend and forwards API requests to the Express function in `api/handler.ts`; `vercel.json` also routes client-side pages such as `/register` to the SPA.

Add the required server-side environment variables in Vercel's project settings, including `DATABASE_URL` and `UPSTASH_BLOB_TOKEN`, then deploy. Local `.env` values are not published.
