import { type ReceiptData, receiptLines } from './escpos';

/**
 * PDF da comanda (pedido do usuário, 01/12/2026: "na opção de PDF, simplesmente baixe o PDF
 * da comanda"). Gera o arquivo aqui mesmo, sem biblioteca: uma página do tamanho do papel da
 * comanda, em Courier (letra de largura fixa, como na impressora térmica), com as mesmas
 * linhas de `receiptLines`. Acentos saem pela codificação WinAnsi (Latin-1).
 */
const COLS = 40;
const SIZE = 10;
const LEAD = 14;
const MARGIN = 24;
const CHAR_W = SIZE * 0.6;

/** Texto → bytes Latin-1 dentro de uma string PDF ( ), com \ ( ) escapados. */
function pdfString(t: string): number[] {
  const out: number[] = [0x28];
  for (const ch of t) {
    let c = ch.codePointAt(0) ?? 0x3f;
    if (ch === '–' || ch === '—' || ch === '−') c = 0x2d;
    else if (ch === '•') c = 0x95;
    else if (c > 0xff) c = 0x3f;
    if (c === 0x28 || c === 0x29 || c === 0x5c) out.push(0x5c);
    out.push(c);
  }
  out.push(0x29);
  return out;
}

const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

/** Bytes do PDF da comanda. */
export function receiptPdfBytes(r: ReceiptData): Uint8Array {
  const lines = receiptLines(r, COLS);
  const width = Math.round(COLS * CHAR_W + MARGIN * 2);
  const height = Math.round(lines.length * LEAD + MARGIN * 2);

  // Conteúdo da página: uma linha de texto por vez, de cima para baixo.
  const content: number[] = [];
  lines.forEach((l, i) => {
    const text = l.center
      ? ' '.repeat(Math.max(0, Math.floor((COLS - l.text.length) / 2))) + l.text
      : l.text;
    if (!text.trim()) return;
    const y = height - MARGIN - SIZE - i * LEAD;
    content.push(...ascii(`BT /${l.bold ? 'F2' : 'F1'} ${SIZE} Tf ${MARGIN} ${y} Td `));
    content.push(...pdfString(text));
    content.push(...ascii(' Tj ET\n'));
  });

  const objects: number[][] = [
    ascii('<< /Type /Catalog /Pages 2 0 R >>'),
    ascii('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),
    ascii(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    ),
    ascii('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>'),
    ascii('<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>'),
    [...ascii(`<< /Length ${content.length} >>\nstream\n`), ...content, ...ascii('\nendstream')],
  ];

  const out: number[] = ascii('%PDF-1.4\n');
  // Comentário binário: avisa aos leitores que o arquivo tem bytes acima de 127.
  out.push(0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a);
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out.push(...ascii(`${i + 1} 0 obj\n`), ...body, ...ascii('\nendobj\n'));
  });
  const xref = out.length;
  out.push(...ascii(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`));
  for (const o of offsets) out.push(...ascii(`${String(o).padStart(10, '0')} 00000 n \n`));
  out.push(
    ...ascii(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`),
  );
  return Uint8Array.from(out);
}

/** Nome do arquivo: "Comanda 123 - Cliente.pdf" (sem caracteres que o Android recusa). */
export function receiptPdfName(r: ReceiptData): string {
  const who = r.customer?.name?.trim();
  const base = `Comanda ${r.number}${who ? ` - ${who}` : ''}`;
  return `${base
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()}.pdf`;
}
