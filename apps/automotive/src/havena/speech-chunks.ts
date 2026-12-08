/**
 * A fala do Lucas sai em pedaços (uma ou duas frases cada): o primeiro pedaço é curto, então o
 * motor de voz começa a falar mais cedo, e a legenda mostra cada pedaço só quando a voz chega
 * nele (pedido de 08/12/2026: "a voz tem que sair junto com o texto, não o texto antes").
 */

/** Tempo médio de fala por letra, em milissegundos (voz em português a ~1,05x). */
export const SPEECH_MS_PER_CHAR = 64;

const MIN_PART = 28;
const MAX_PART = 150;

/** Divide a fala nas frases, juntando as muito curtas e quebrando as muito longas. */
export function splitSpeech(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  // Fim de frase: . ! ? … seguidos de espaço (sem quebrar "R$ 1.234,50" nem "3.5").
  const sentences = clean.split(/(?<=[.!?…])\s+/).filter(Boolean);
  const parts: string[] = [];
  for (const s of sentences) {
    for (const piece of breakLong(s)) {
      const last = parts[parts.length - 1];
      // Pedaço curto demais ("Ok.", "Pronto.") vai junto com o seguinte.
      if (last !== undefined && last.length < MIN_PART)
        parts[parts.length - 1] = `${last} ${piece}`;
      else parts.push(piece);
    }
  }
  const tail = parts[parts.length - 1];
  const before = parts[parts.length - 2];
  // O último pedaço também não fica curto sozinho.
  if (parts.length > 1 && tail !== undefined && before !== undefined && tail.length < MIN_PART) {
    parts.splice(parts.length - 2, 2, `${before} ${tail}`);
  }
  return parts;
}

/** Frase muito longa: quebra na vírgula mais perto do meio. */
function breakLong(s: string): string[] {
  if (s.length <= MAX_PART) return [s];
  const mid = s.length / 2;
  let best = -1;
  for (let i = 0; i < s.length; i++) {
    if ((s[i] === ',' || s[i] === ';') && s[i + 1] === ' ') {
      if (best < 0 || Math.abs(i - mid) < Math.abs(best - mid)) best = i;
    }
  }
  if (best < 20 || best > s.length - 20) return [s];
  return [...breakLong(s.slice(0, best + 1)), ...breakLong(s.slice(best + 2))];
}
