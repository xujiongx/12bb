import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// Load the same inline assets as Vite without starting a web server or a speech model.
export function inlineAssets() {
  return registerHooks({
    load(url, context, next) {
      const file = new URL(url);
      if (!['?inline', '?raw'].includes(file.search)) return next(url, context);
      const content =
        file.search === '?inline'
          ? 'data:audio/wav;base64,' + readFileSync(file, 'base64')
          : readFileSync(file, 'utf8');
      return {
        format: 'module',
        source: 'export default ' + JSON.stringify(content),
        shortCircuit: true,
      };
    },
  });
}
