import { describe, expect, it } from 'vitest';
import { versionLabel } from './version';

describe('the version in the footer', () => {
  it('shows the version it serves', () => {
    expect(versionLabel('0.3.0')).toBe('Versão 0.3.0');
  });

  it('says it in English on a page in English (RN-SITE-002)', () => {
    expect(versionLabel('0.6.0', 'en-US')).toBe('Version 0.6.0');
    expect(versionLabel('0.6.0', 'pt-BR')).toBe('Versão 0.6.0');
  });

  it('shows no version while none is known', () => {
    expect(versionLabel(null)).toBe('');
  });
});
