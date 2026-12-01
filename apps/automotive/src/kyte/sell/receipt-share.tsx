import { View } from 'react-native';
import { composeWhatsApp } from '../../integrations/contact';
import { SendToSheet } from '../../whatsapp/share-sheet';
import { kyteShareTargets, simShareTargets } from '../../whatsapp/share-targets';
import { CONTACTS, type SimMessage } from '../../whatsapp/sim/data';
import { deliver, simNow } from '../../whatsapp/sim/outbox';
import { type ReceiptData, receiptPlainText } from '../print/escpos';
import { PREVIEW } from '../store';

/**
 * "Compartilhar" do recibo: abre o "Enviar para" do WhatsApp.
 * - Preview: contatos do WhatsApp simulado (fictícios); o recibo chega nas conversas
 *   escolhidas como documento, com a mensagem opcional embaixo.
 * - App: clientes do Kyte com telefone; abre a conversa no WhatsApp com o recibo escrito e
 *   a pessoa toca em enviar (nada sai sozinho).
 */
export function ReceiptShare({
  data: r,
  onClose,
  onSent,
  onFail,
  router,
}: {
  data: ReceiptData;
  onClose: () => void;
  onSent: (text: string) => void;
  onFail: (e: unknown) => void;
  router: { replace: (href: '/whatsapp') => void };
}) {
  const thumb = <ReceiptThumb />;

  if (PREVIEW) {
    const { frequent, recent } = simShareTargets();
    const byId = new Map(CONTACTS.map((c) => [c.id, c]));
    return (
      <SendToSheet
        frequent={frequent}
        recent={recent}
        thumb={thumb}
        onClose={onClose}
        onSend={(ids, caption) => {
          const stamp = Date.now();
          deliver(
            ids.map((id) => {
              const messages: SimMessage[] = [
                {
                  id: `r${stamp}${id}`,
                  out: true,
                  kind: 'doc',
                  text: `Recibo #${r.number}`,
                  meta: 'PDF · 1 página',
                  time: simNow(),
                  day: 'Hoje',
                },
              ];
              if (caption)
                messages.push({
                  id: `r${stamp}${id}t`,
                  out: true,
                  text: caption,
                  time: simNow(),
                  day: 'Hoje',
                });
              return { chatId: id, messages };
            }),
          );
          const names = ids.map((id) => byId.get(id)?.name.split(' ')[0]).filter(Boolean);
          onSent(
            names.length === 1
              ? `Recibo enviado para ${names[0]}.`
              : `Recibo enviado para ${names.length} conversas.`,
          );
        }}
      />
    );
  }

  // App: clientes do Kyte com telefone (o do recibo primeiro).
  const { frequent, recent, people } = kyteShareTargets(r.customer);
  return (
    <SendToSheet
      single
      frequent={frequent}
      recent={recent}
      thumb={thumb}
      onClose={onClose}
      onSend={(ids, caption) => {
        const id = ids[0];
        const who = people.find((c) => c.id === id);
        if (!who) return;
        const text = [caption, receiptPlainText(r)].filter(Boolean).join('\n\n');
        if (composeWhatsApp({ to: who.name, phone: who.phone, text }, router) === 'invalid')
          onFail(new Error(`O telefone de ${who.name} não parece válido.`));
      }}
    />
  );
}

/** Miniatura do recibo (papel com linhas), na barra de envio. */
function ReceiptThumb() {
  const line = (w: `${number}%`, bold?: boolean) => (
    <View
      style={{
        width: w,
        height: bold ? 5 : 3,
        borderRadius: 2,
        backgroundColor: bold ? '#2E3A59' : '#C9CED6',
      }}
    />
  );
  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF', padding: 10, gap: 5 }}>
      <View style={{ alignItems: 'flex-end' }}>{line('60%', true)}</View>
      {line('45%')}
      <View style={{ height: 2, backgroundColor: '#2E3A59', marginVertical: 2 }} />
      {line('90%')}
      {line('75%')}
      {line('85%')}
      <View style={{ alignItems: 'flex-end' }}>{line('50%', true)}</View>
    </View>
  );
}
