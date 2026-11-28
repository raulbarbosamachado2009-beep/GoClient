import { describe, expect, it, vi } from 'vitest';

const abort = vi.fn();
vi.mock('expo-speech-recognition', () => ({ ExpoSpeechRecognitionModule: { abort } }));

const { mic } = await import('./mic');

describe('microfone compartilhado', () => {
  it('a gravação do WhatsApp tira o microfone do Lucas e devolve depois', () => {
    expect(mic.claim('wake')).toBe('same');
    expect(mic.claim('web')).toBe('switched');
    expect(abort).toHaveBeenCalledTimes(1);
    // Enquanto o WhatsApp grava, nem a ativação nem a conversa reabrem o microfone.
    expect(mic.claim('wake')).toBe('denied');
    expect(mic.claim('session')).toBe('denied');
    mic.release('web');
    expect(mic.owner()).toBeNull();
    expect(mic.claim('wake')).toBe('same');
    mic.release('wake');
  });

  it('a conversa com o Lucas aberta também cede para a gravação', () => {
    mic.claim('session');
    expect(mic.claim('web')).toBe('switched');
    expect(mic.owner()).toBe('web');
    mic.release('web');
  });
});
