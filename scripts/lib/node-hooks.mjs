/**
 * Lets CLI scripts import the app's server-only modules (src/lib/storage/*): Next.js provides
 * the 'server-only' marker package at build time, so for plain Node it resolves to an empty module.
 * Loaded with: node --import ./scripts/lib/node-hooks.mjs …
 */
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'server-only') return { url: 'data:text/javascript,export{}', shortCircuit: true };
    return nextResolve(specifier, context);
  },
});
