// Bundles the Express API into one CommonJS file for Vercel: api/index.js
import { build } from 'esbuild';

await build({
  entryPoints: ['server/vercel.ts'],
  outfile: 'api/index.js',
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  minify: false,
  sourcemap: false,
  legalComments: 'none',
  // Vercel expects the exported request handler itself, not { default: handler }.
  footer: { js: 'module.exports = module.exports.default || module.exports;' },
  banner: { js: '/* GENERATED FILE: run "npm run build:api". Source: server/*.ts */' },
  logLevel: 'info',
});
