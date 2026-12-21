import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGES } from '../vite.config';

/** The legal pages of each language, and the address of each (RN-SITE-002). */
const LEGAL = {
  'pt-BR': { privacy: '/pt/privacy', terms: '/pt/terms' },
  'en-US': { privacy: '/en/privacy', terms: '/en/terms' },
} as const;

function read(page: string): string {
  return readFileSync(new URL(`../${page}`, import.meta.url), 'utf8');
}

function footerOf(html: string): string {
  const footer = /<footer[\s\S]*?<\/footer>/.exec(html)?.[0];
  if (!footer) throw new Error('the page has no footer');
  return footer;
}

function langOf(html: string): keyof typeof LEGAL {
  const lang = /<html lang="([^"]+)"/.exec(html)?.[1];
  if (lang !== 'pt-BR' && lang !== 'en-US') throw new Error(`unexpected language ${lang}`);
  return lang;
}

describe('the pages of the website', () => {
  it('serves the privacy policy and the terms of use at an address of their own, in pt-BR and en-US (RN-SITE-002)', () => {
    for (const [lang, pages] of Object.entries(LEGAL)) {
      for (const address of Object.values(pages)) {
        const page = `${address.slice(1)}/index.html`;
        expect(Object.values(PAGES)).toContain(page);
        expect(langOf(read(page))).toBe(lang);
      }
    }
  });

  it('links the privacy policy and the terms of use of its language from the footer of every page (RN-SITE-002)', () => {
    for (const page of Object.values(PAGES)) {
      const html = read(page);
      const footer = footerOf(html);
      const { privacy, terms } = LEGAL[langOf(html)];
      expect(footer, page).toContain(`href="${privacy}"`);
      expect(footer, page).toContain(`href="${terms}"`);
      expect(footer, page).toContain('id="version"');
    }
  });

  it('links each legal page to its counterpart in the other language', () => {
    const pairs = [
      [LEGAL['pt-BR'].privacy, LEGAL['en-US'].privacy],
      [LEGAL['pt-BR'].terms, LEGAL['en-US'].terms],
    ];
    for (const [pt, en] of pairs) {
      expect(read(`${pt!.slice(1)}/index.html`)).toContain(`href="${en}"`);
      expect(read(`${en!.slice(1)}/index.html`)).toContain(`href="${pt}"`);
    }
  });

  it('gives the privacy policy a contact for the rights of the LGPD', () => {
    for (const { privacy } of Object.values(LEGAL)) {
      expect(read(`${privacy.slice(1)}/index.html`)).toContain('mailto:privacy@memorysmith.app');
    }
  });
});
