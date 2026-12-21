import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

/**
 * `/config.json` for `vite dev`.
 *
 * In production the release publishes that file beside the build, with the
 * environment, the version and the commit it serves. On a workstation there is
 * no release, so the dev server answers it from `config.local.json`, which is
 * untracked. Nothing of it reaches a build: the file is not in `public/`, and
 * the plugin only runs while serving.
 */
function localRuntimeConfig(): Plugin {
  const local = new URL('./config.local.json', import.meta.url);
  return {
    name: 'memorysmith-site-local-runtime-config',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/config.json', (_request, response) => {
        if (!existsSync(local)) {
          response.statusCode = 404;
          response.end('Copy memorysmithapp-site-frontend/config.example.json to config.local.json.');
          return;
        }
        response.setHeader('content-type', 'application/json');
        response.setHeader('cache-control', 'no-store');
        response.end(readFileSync(local));
      });
    },
  };
}

/**
 * The pages of the build, each an entry document served at its own address:
 * the home page at `/`, and the privacy policy and the terms of use in pt-BR
 * under `/pt/` and in en-US under `/en/` (RN-SITE-002). CloudFront answers a
 * path with no extension with the `index.html` of its folder.
 */
export const PAGES: Readonly<Record<string, string>> = {
  home: 'index.html',
  'pt-privacy': 'pt/privacy/index.html',
  'pt-terms': 'pt/terms/index.html',
  'en-privacy': 'en/privacy/index.html',
  'en-terms': 'en/terms/index.html',
};

export default defineConfig({
  plugins: [localRuntimeConfig()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        Object.entries(PAGES).map(([name, page]) => [name, fileURLToPath(new URL(page, import.meta.url))]),
      ),
    },
  },
});
