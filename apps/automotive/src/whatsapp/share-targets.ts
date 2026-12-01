import { cachedCustomers } from '../kyte/store';
import type { ShareTarget } from './share-sheet';
import { CHATS, CONTACTS } from './sim/data';

/**
 * Listas de contatos do "Enviar para" (`SendToSheet`), para qualquer tela que compartilhe
 * algo pelo WhatsApp (recibo do Kyte, localização no Mapa...).
 */

/** Preview: contatos do WhatsApp simulado (favoritos em "frequentes", depois as conversas). */
export function simShareTargets(): { frequent: ShareTarget[]; recent: ShareTarget[] } {
  const byId = new Map(CONTACTS.map((c) => [c.id, c]));
  const target = (id: string): ShareTarget | null => {
    const c = byId.get(id);
    if (!c) return null;
    return {
      id: c.id,
      name: c.name,
      group: !!c.members,
      sub: c.members ? c.members.join(', ') : c.about,
    };
  };
  const frequent = CONTACTS.filter((c) => c.favorite)
    .map((c) => target(c.id))
    .filter((t): t is ShareTarget => !!t);
  const seen = new Set(frequent.map((t) => t.id));
  const recent = CHATS.map((ch) => ch.contact)
    .filter((id, i, all) => !seen.has(id) && all.indexOf(id) === i)
    .map(target)
    .filter((t): t is ShareTarget => !!t);
  return { frequent, recent };
}

export type KytePerson = { id: string; name: string; phone: string };

/**
 * App: clientes do Kyte com telefone. `first` (ex.: o cliente do recibo) vai em
 * "frequentes" com o id "first".
 */
export function kyteShareTargets(first?: { name: string; phone: string } | null): {
  frequent: ShareTarget[];
  recent: ShareTarget[];
  people: KytePerson[];
} {
  const own = first?.phone?.trim() ? first : null;
  const people: KytePerson[] = (cachedCustomers() ?? [])
    .filter((c) => c.phone.trim() && (!own || c.phone !== own.phone))
    .slice(0, 80) // lista leve: abre sem travar mesmo com a carteira inteira
    .map((c) => ({ id: c.id, name: c.name, phone: c.phone }));
  const frequent: ShareTarget[] = own ? [{ id: 'first', name: own.name, sub: own.phone }] : [];
  const recent: ShareTarget[] = people.map((c) => ({ id: c.id, name: c.name, sub: c.phone }));
  if (own) people.unshift({ id: 'first', name: own.name, phone: own.phone });
  return { frequent, recent, people };
}
