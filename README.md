# AI-Powered Live Code Editor

An AI-powered live HTML, CSS, and JavaScript code editor with an instant preview pane and a server-side Groq API proxy (`POST /api/generate`).

## Files

- `index.html` — Live HTML/CSS/JS editor, preview iframe, and AI chatbox UI
- `api/generate.js` — Vercel serverless function for `POST /api/generate`
- `server.js` — Local Node.js server (no dependencies required, Node >= 18)
- `vercel.json` — Minimal Vercel configuration

## Deploy on Vercel (Live Link)

1. Go to [vercel.com/new](https://vercel.com/new) and import this GitHub repository.
2. Under **Environment Variables**, add:
   - Name: `GROQ_API_KEY`
   - Value: your Groq API key
3. Click **Deploy**.

Your live URL will serve `index.html` and route `/api/generate` to `api/generate.js`.

## Run Locally

Requires Node.js 18+.

1. Set `GROQ_API_KEY` in your environment (or place your Groq API key in a local `.env-API` file, which is ignored by Git).
2. Run:

```bash
npm start
```

3. Open `http://localhost:3000`.
