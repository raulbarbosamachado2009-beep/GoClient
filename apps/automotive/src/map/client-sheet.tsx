import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { openWhatsApp } from '../integrations/contact';
import { comandaDate, fmtQty } from '../kyte/model';
import type { MockClient } from '../mocks/data';
import { concentric, spacing, useColors } from '../theme';
import { KyteLogo } from '../ui/brand';
import { Marquee } from '../ui/marquee';
import { Avatar, Icon, Text, Touchable } from '../ui/primitives';
import { DragSheet, SHEET_INNER } from './phone-sheet';
import { money, useCustomerSituation } from './situation';
import { isPlace } from './stops';

const CARD_INNER = concentric(SHEET_INNER, spacing[4]);

/**
 * Cartão do cliente no Mapa do celular, como aba puxável (pedido de 03/12/2026, com a aba do
 * Google Maps como referência de movimento): presa à borda de baixo, largura fixa, três alturas.
 * Recolhida: foto, nome e endereço. Puxando: a comanda da última venda (com "Ver no Kyte") e
 * quanto o cliente deve. Por último, lá embaixo: "Avisar cliente" no WhatsApp.
 */
export function ClientSheet({
  client,
  onClose,
  onStart,
  navigating = false,
}: {
  client: MockClient;
  onClose: () => void;
  /** "Iniciar" no rodapé do cartão (some durante a navegação). */
  onStart?: () => void;
  navigating?: boolean;
}) {
  const c = useColors();
  // Endereço escolhido na busca ("p:…"): não é um cliente, então não tem venda, situação no
  // Kyte nem "Avisar cliente" (relato de 08/12/2026).
  const place = isPlace(client.id);
  const { situation, lastSale, loading, openInKyte } = useCustomerSituation(client);
  const owes = situation.owesCents > 0;
  const credit = !owes && situation.creditCents > 0;
  const address = [client.address, client.district.split(' · ')[0]].filter(Boolean).join(' · ');

  return (
    <DragSheet
      key={client.id}
      initial={0}
      collapsed={onStart && !navigating ? 246 : 150}
      fit
      // Meio: comanda e quanto deve; o "Avisar cliente" aparece puxando até o fim.
      mid={0.5}
      header={
        <View style={{ gap: spacing[4] }}>
          <View style={styles.head}>
            <Avatar name={client.name} size={84} radius={SHEET_INNER} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="title2" numberOfLines={1}>
                {client.tradeName}
              </Text>
              <Marquee
                text={address}
                lineHeight={34}
                style={{ fontSize: 27, lineHeight: 34, color: c.textSecondary }}
              />
            </View>
            <Touchable
              accessibilityRole="button"
              accessibilityLabel="Fechar cliente"
              onPress={onClose}
              style={[styles.close, { backgroundColor: c.fill }]}
            >
              <Icon name="close" size={30} color={c.textSecondary} />
            </Touchable>
          </View>
          {onStart && !navigating && (
            <Touchable
              accessibilityRole="button"
              accessibilityLabel={`Iniciar a navegação até ${client.tradeName}`}
              onPress={onStart}
              scaleTo={0.97}
              style={[styles.start, { backgroundColor: c.accent }]}
            >
              <Icon name="navigate" size={36} color="#FFFFFF" />
              <Text variant="headline" color="#FFFFFF">
                Iniciar
              </Text>
            </Touchable>
          )}
        </View>
      }
    >
      {place ? null : (
        <>
          {/* Comanda da última venda. */}
          <View style={[styles.card, { backgroundColor: c.fill }]}>
            <View style={styles.cardHead}>
              <Text variant="headline" style={{ fontSize: 30, lineHeight: 36, flex: 1 }}>
                Última venda
              </Text>
              {lastSale && (
                <Touchable
                  accessibilityRole="button"
                  accessibilityLabel="Ver a comanda no Kyte"
                  onPress={() => openInKyte(lastSale)}
                  style={styles.kyte}
                >
                  <Text variant="headline" tone="accent" style={{ fontSize: 26, lineHeight: 32 }}>
                    Ver no Kyte
                  </Text>
                  <KyteLogo size={40} />
                </Touchable>
              )}
            </View>
            {loading ? (
              <ActivityIndicator color={c.textSecondary} style={{ paddingVertical: spacing[4] }} />
            ) : lastSale ? (
              <>
                <Text variant="body" tone="secondary" style={styles.meta}>
                  {[
                    lastSale.date != null ? comandaDate(lastSale.date) : '',
                    lastSale.number ? `#${lastSale.number}` : '',
                    lastSale.payment,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                <View style={[styles.sep, { backgroundColor: c.separator }]} />
                {lastSale.items.slice(0, 6).map((it) => (
                  <View key={`${it.name}-${it.qty}-${it.total}`} style={styles.item}>
                    <Text variant="body" style={styles.qty}>
                      {fmtQty(it.qty)}x
                    </Text>
                    <Text variant="body" numberOfLines={1} style={[styles.itemText, { flex: 1 }]}>
                      {it.name}
                    </Text>
                    <Text variant="body" style={styles.itemText}>
                      {money(Math.round((it.total ?? 0) * 100))}
                    </Text>
                  </View>
                ))}
                {lastSale.items.length > 6 && (
                  <Text variant="body" tone="secondary" style={styles.meta}>
                    + {lastSale.items.length - 6} itens
                  </Text>
                )}
                <View style={[styles.sep, { backgroundColor: c.separator }]} />
                <View style={styles.item}>
                  <Text variant="headline" style={[styles.itemText, { flex: 1 }]}>
                    Total
                  </Text>
                  <Text variant="headline" style={styles.itemText}>
                    {money(Math.round((lastSale.total ?? 0) * 100))}
                  </Text>
                </View>
              </>
            ) : (
              <Text variant="body" tone="secondary" style={styles.meta}>
                Nenhuma venda deste cliente no Kyte.
              </Text>
            )}
          </View>

          {/* Quanto deve. */}
          <View style={[styles.card, styles.owe, { backgroundColor: c.fill }]}>
            <View style={{ flex: 1 }}>
              <Text variant="headline" tone="secondary" style={{ fontSize: 26, lineHeight: 32 }}>
                {owes ? 'Deve' : credit ? 'Tem crédito de' : 'Situação'}
              </Text>
              <Text variant="body" tone="secondary" style={styles.meta}>
                {owes
                  ? situation.open.length === 1
                    ? 'De 1 venda em aberto'
                    : situation.open.length > 1
                      ? `De ${situation.open.length} vendas em aberto`
                      : 'Saldo da Conta do Kyte'
                  : 'Conta do Kyte'}
              </Text>
            </View>
            {owes || credit ? (
              <Text
                variant="title"
                style={{ fontSize: 46, lineHeight: 54, color: owes ? c.danger : c.success }}
              >
                {money(owes ? situation.owesCents : situation.creditCents)}
              </Text>
            ) : (
              <View style={styles.ok}>
                <Icon name="checkmark-circle" size={40} color={c.success} />
                <Text variant="title" style={{ fontSize: 38, lineHeight: 46 }}>
                  Em dia
                </Text>
              </View>
            )}
          </View>

          {/* Por último: avisar o cliente pelo WhatsApp. */}
          <Touchable
            accessibilityRole="button"
            accessibilityLabel={`Avisar ${client.tradeName} pelo WhatsApp`}
            onPress={() => openWhatsApp(client.phone)}
            scaleTo={0.97}
            style={[styles.wa, { backgroundColor: '#25D366' }]}
          >
            <Icon name="logo-whatsapp" size={44} color="#FFFFFF" />
            <Text variant="headline" color="#FFFFFF">
              Avisar cliente
            </Text>
          </Touchable>
        </>
      )}
    </DragSheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  close: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: CARD_INNER + spacing[4],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    gap: spacing[2],
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  kyte: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  meta: { fontSize: 24, lineHeight: 30 },
  sep: { height: StyleSheet.hairlineWidth, marginVertical: spacing[1] },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  qty: { fontSize: 27, lineHeight: 34, minWidth: 52 },
  itemText: { fontSize: 27, lineHeight: 34 },
  owe: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  ok: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  start: {
    height: 84,
    borderRadius: SHEET_INNER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
  },
  wa: {
    height: 96,
    borderRadius: SHEET_INNER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
  },
});
