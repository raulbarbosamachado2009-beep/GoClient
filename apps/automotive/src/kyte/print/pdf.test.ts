import { describe, expect, it } from 'vitest';
import type { ReceiptData } from './escpos';
import { receiptPdfBytes, receiptPdfName } from './pdf';

const r: ReceiptData = {
  number: '42',
  date: Date.UTC(2026, 11, 1, 15, 0),
  store: { name: 'Loja', header: '', footer: 'Obrigado (volte sempre)' },
  customer: { name: 'João: Açaí/Café', phone: '11 99999-0000', district: 'Centro' },
  note: '',
  lines: [{ qty: 2, name: 'Pão de queijo', unitCents: 500, totalCents: 1000 }],
  discountCents: 0,
  totalCents: 1000,
  payment: 'Dinheiro',
};

const latin1 = (b: Uint8Array) => Array.from(b, (c) => String.fromCharCode(c)).join('');

describe('PDF da comanda', () => {
  it('gera um PDF válido com xref certo', () => {
    const s = latin1(receiptPdfBytes(r));
    expect(s.startsWith('%PDF-1.4')).toBe(true);
    expect(s.trimEnd().endsWith('%%EOF')).toBe(true);
    const start = Number(s.match(/startxref\n(\d+)/)?.[1]);
    expect(s.slice(start, start + 4)).toBe('xref');
    // Cada entrada do xref aponta para "N 0 obj".
    const entries = [...s.slice(start).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
    entries.forEach((o, i) => {
      expect(s.slice(o, o + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`);
    });
  });

  it('mantém acentos (Latin-1) e escapa parênteses', () => {
    const s = latin1(receiptPdfBytes(r));
    expect(s).toContain('Pão de queijo');
    expect(s).toContain('\\(volte sempre\\)');
  });

  it('nome do arquivo sem caracteres proibidos', () => {
    expect(receiptPdfName(r)).toBe('Comanda 42 - João Açaí Café.pdf');
  });
});
