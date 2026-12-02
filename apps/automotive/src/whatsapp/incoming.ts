/**
 * Mensagens que acabaram de chegar, comparando duas leituras da lista de conversas do
 * WhatsApp Web (`wa-list`). Serve para o aviso no alto da tela (`shell/message-banner.tsx`).
 *
 * Uma conversa conta como "mensagem nova" quando o número de não lidas dela subiu, a última
 * mensagem não é nossa e a prévia mudou (ou a conversa apareceu agora já com não lidas).
 * A primeira leitura (lista anterior vazia) nunca avisa: são mensagens antigas.
 */
export interface IncomingRow {
  name: string;
  preview: string;
  unread: number;
  photo: string;
  out: boolean;
  group: boolean;
}

export interface Incoming {
  /** Conversa (no WhatsApp de verdade o id é o nome dela). */
  chatId: string;
  name: string;
  text: string;
  photo?: string;
  group?: boolean;
}

export function incomingFrom(prev: IncomingRow[], next: IncomingRow[]): Incoming[] {
  if (!prev.length) return [];
  const before = new Map(prev.map((r) => [r.name, r]));
  const out: Incoming[] = [];
  for (const r of next) {
    if (r.out || r.unread <= 0) continue;
    const p = before.get(r.name);
    const grew = r.unread > (p?.unread ?? 0);
    const changed = !p || p.preview !== r.preview;
    if (!grew || !changed) continue;
    out.push({
      chatId: r.name,
      name: r.name,
      text: r.preview,
      photo: r.photo || undefined,
      group: r.group || undefined,
    });
  }
  return out;
}
