import { describe, expect, it } from 'vitest';
import { describeModel, parseManifest, shouldAutoDownload } from './offline-model-rules';

const sha = 'a'.repeat(64);

describe('download da IA offline', () => {
  it('aceita só manifestos completos e com https', () => {
    const ok = { file: 'x.gguf', size: 4e8, sha256: sha.toUpperCase(), urls: ['https://a/b'] };
    expect(parseManifest(ok)?.sha256).toBe(sha);
    expect(parseManifest({ ...ok, urls: ['http://a/b'] })).toBeNull();
    expect(parseManifest({ ...ok, sha256: 'abc' })).toBeNull();
    expect(parseManifest({ ...ok, size: 10 })).toBeNull();
    expect(parseManifest(null)).toBeNull();
  });

  it('baixa sozinho só no Wi‑Fi, com a opção ligada e sem pausa manual', () => {
    const base = { auto: true, wifi: true, status: 'missing' as const, pausedByUser: false };
    expect(shouldAutoDownload(base)).toBe(true);
    expect(shouldAutoDownload({ ...base, wifi: false })).toBe(false);
    expect(shouldAutoDownload({ ...base, auto: false })).toBe(false);
    expect(shouldAutoDownload({ ...base, pausedByUser: true })).toBe(false);
    expect(shouldAutoDownload({ ...base, status: 'error' })).toBe(true);
    expect(shouldAutoDownload({ ...base, status: 'ready' })).toBe(false);
    expect(shouldAutoDownload({ ...base, status: 'unsupported' })).toBe(false);
  });

  it('mostra o progresso em porcentagem e MB', () => {
    const t = describeModel({
      status: 'downloading',
      received: 100 * 1048576,
      total: 400 * 1048576,
    });
    expect(t).toBe('Baixando… 25% (100 de 400 MB)');
  });
});
