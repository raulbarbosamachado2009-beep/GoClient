import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { composeWhatsApp } from '../integrations/contact';
import { cachedCustomers, PREVIEW } from '../kyte/store';
import { Icon } from '../ui/primitives';
import { SendToSheet, type ShareTarget } from '../whatsapp/share-sheet';
import { CHATS, CONTACTS, type SimMessage } from '../whatsapp/sim/data';
import { deliver, simNow } from '../whatsapp/sim/outbox';
import { locationShareText, placeShareText } from './places-model';
import { getLastPosition } from './use-live-map';

/**
 * "Compartilhar" do Mapa (01/12/2026): a localização atual ou um local salvo vai pelo
 * mesmo "Enviar para" do WhatsApp do recibo do Kyte. No Preview chega nas conversas
 * simuladas como localização; no app abre a conversa com o texto e o link do mapa escritos,
 * e a pessoa toca em enviar (nada sai sozinho).
 */
interface ShareRequest {
  /** Título do cartão de localização ("Minha localização", "Casa"...). */
  title: string;
  /** Linha de baixo (endereço). */
  sub: string;
  text: string;
}

let current: ShareRequest | null = null;
const listeners = new Set<() => void>();
function set(r: ShareRequest | null) {
  current = r;
  for (const l of listeners) l();
}

/** Compartilha um local salvo (recente, Casa, Trabalho). */
export function sharePlace(p: { title: string; address: string }) {
  set({ title: p.title, sub: p.address, text: placeShareText(p) });
}

/** Compartilha onde o carro está agora (GPS; no Preview, um ponto de exemplo). */
export async function shareMyLocation() {
  const last = getLastPosition();
  let at = last ? { lat: last.latitude, lng: last.longitude } : null;
  if (!at && Platform.OS === 'web') at = { lat: -22.9056, lng: -47.0608 };
  if (!at) {
    try {
      const p =
        (await Location.getLastKnownPositionAsync()) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      if (p) at = { lat: p.coords.latitude, lng: p.coords.longitude };
    } catch {
      // Sem permissão ou sem GPS: vai o texto sem o link.
    }
  }
  set({ title: 'Minha localização', sub: 'Localização atual', text: locationShareText(at) });
}

/** Fica por cima do Mapa (celular e multimídia) e mostra o "Enviar para" quando pedido. */
export function ShareHost() {
  const req = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
  const router = useRouter();
  if (!req) return null;
  const close = () => set(null);
  const thumb = <PinThumb />;

  if (PREVIEW) {
    const byId = new Map(CONTACTS.map((c) => [c.id, c]));
    const target = (id: string): ShareTarget | null => {
      const c = byId.get(id);
      return c
        ? { id: c.id, name: c.name, group: !!c.members, sub: c.members?.join(', ') ?? c.about }
        : null;
    };
    const frequent = CONTACTS.filter((c) => c.favorite)
      .map((c) => target(c.id))
      .filter((t): t is ShareTarget => !!t);
    const seen = new Set(frequent.map((t) => t.id));
    const recent = CHATS.map((ch) => ch.contact)
      .filter((id) => !seen.has(id))
      .map(target)
      .filter((t): t is ShareTarget => !!t);
    return (
      <SendToSheet
        frequent={frequent}
        recent={recent}
        thumb={thumb}
        onClose={close}
        onSend={(ids, caption) => {
          const stamp = Date.now();
          deliver(
            ids.map((id) => {
              const messages: SimMessage[] = [
                {
                  id: `l${stamp}${id}`,
                  out: true,
                  kind: 'location',
                  text: req.title,
                  meta: req.sub,
                  time: simNow(),
                  day: 'Hoje',
                },
              ];
              if (caption)
                messages.push({
                  id: `l${stamp}${id}t`,
                  out: true,
                  text: caption,
                  time: simNow(),
                  day: 'Hoje',
                });
              return { chatId: id, messages };
            }),
          );
          close();
        }}
      />
    );
  }

  // App: clientes do Kyte com telefone; abre a conversa com o texto pronto.
  const customers = (cachedCustomers() ?? []).filter((c) => c.phone.trim());
  return (
    <SendToSheet
      single
      frequent={[]}
      recent={customers.slice(0, 60).map((c) => ({ id: c.id, name: c.name, sub: c.phone }))}
      thumb={thumb}
      onClose={close}
      onSend={(ids, caption) => {
        const who = customers.find((c) => c.id === ids[0]);
        if (!who) return;
        const text = [caption, req.text].filter(Boolean).join('\n\n');
        close();
        composeWhatsApp({ to: who.name, phone: who.phone, text }, router);
      }}
    />
  );
}

function PinThumb() {
  return (
    <View style={styles.thumb}>
      <Icon name="location" size={34} color="#FF3B30" />
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E4EDE6' },
});
