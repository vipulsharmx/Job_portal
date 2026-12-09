// Source for the Vercel serverless function. `npm run build:api` bundles this file (and everything it
// imports) into api/index.js, a single plain CommonJS file, so Vercel never has to compile TypeScript
// or trace node_modules for the API.
import app from './app';

export default app;
