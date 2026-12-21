/**
 * The version a page serves, in its footer, as the release that published it
 * names it in `/config.json` (RN-SITE-001), in the language of the page.
 */

import { loadRuntimeConfig } from './runtime-config';

/** What the footer says, in the page's language: nothing while the version is unknown. */
export function versionLabel(version: string | null, lang = 'pt-BR'): string {
  if (!version) return '';
  return lang.toLowerCase().startsWith('en') ? `Version ${version}` : `Versão ${version}`;
}

const slot = typeof document === 'undefined' ? null : document.getElementById('version');
if (slot) {
  loadRuntimeConfig()
    .then((config) => {
      slot.textContent = versionLabel(config.version, document.documentElement.lang);
    })
    .catch((error: unknown) => console.error(error));
}
