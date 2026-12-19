# Amity WorkGraph — Frontend

React + Vite SPA. See the [repository README](../README.md) for the full
architecture, the Cloud Setup wizard, and Vercel deployment instructions.

## Develop

```bash
npm install
npm run dev     # http://localhost:5173 (proxies /api → http://localhost:3001)
npm run build   # production bundle in dist/
npm run lint
```

## Key folders

- `src/lib/api.js` — single data-access entry point; routes requests to the
  live backend or the in-browser demo store based on the wizard choice.
- `src/lib/demoStore.js` — full client-side mirror of the REST API.
- `src/lib/cloudConfig.js` — localStorage-backed cloud configuration + health checks.
- `src/components/CloudWizard.jsx` — the cloud setup overlay.
- `src/context/CloudContext.jsx` — wizard state, auto-reopens when the backend goes unreachable.
