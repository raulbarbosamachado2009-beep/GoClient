import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import {
  brl,
  comandaDate,
  fmtQty,
  type KyteSale,
  paymentKind,
  salesForCustomer,
} from '../kyte/model';
import { useKyteList } from '../kyte/store';
import type { MockClient } from '../mocks/data';
import { spacing, useColors } from '../theme';
import { KyteLogo } from '../ui/brand';
import { Icon, IconButton, type IconName, Text, Touchable } from '../ui/primitives';

/** Itens mostrados antes do "+ N itens" (o resto está em "Ver no Kyte"). */
const MAX_ITEMS = 4;

const PAYMENT_ICON: Record<ReturnType<typeof paymentKind>, IconName> = {
  cash: 'cash-outline',
  card: 'card-outline',
  pix: 'flash-outline',
  credit: 'document-text-outline',
  other: 'wallet-outline',
};

/**
 * "Última venda" no cartão do cliente do Mapa (multimídia), no lugar do antigo "Próxima
 * parada" (pedido do usuário em 29/11/2026): a comanda da venda mais recente daquele cliente
 * no Kyte, com o mesmo conteúdo da tela de comanda do Kyte (data e hora, total, pagamento,
 * número e itens). "Ver no Kyte" abre essa comanda na aba Kyte. A venda vem do Histórico
 * lido do Kyte, casada pelo nome ou telefone do cliente (`salesForCustomer`).
 */
export function LastSale({
  client,
  tile,
  radius,
  onClose,
}: {
  client: MockClient;
  /** Fundo dos blocos internos (o mesmo dos botões do cartão). */
  tile: string;
  /** Raio dos blocos internos (concêntrico com o cartão). */
  radius: number;
  onClose: () => void;
}) {
  const c = useColors();
  const router = useRouter();
  const data = useKyteList('sale');
  const sale = useMemo(
    () => salesForCustomer(data.list ?? [], client, 1)[0] ?? null,
    [data.list, client],
  );

  const openInKyte = (s: KyteSale) =>
    router.replace({
      pathname: '/kyte',
      params: {
        secao: 'historico',
        cliente: s.customer?.name ?? client.tradeName,
        venda: s.id,
        t: String(Date.now()),
      },
    });

  const header = (
    <View style={styles.header}>
      <IconButton
        icon="chevron-back"
        size={72}
        iconSize={38}
        variant="gray"
        accessibilityLabel="Voltar para o cliente"
        onPress={onClose}
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          variant="headline"
          tone="secondary"
          numberOfLines={1}
          style={{ fontSize: 28, lineHeight: 34 }}
        >
          Última venda · {client.tradeName || client.name}
        </Text>
        <Text variant="title" numberOfLines={1} style={{ fontSize: 40, lineHeight: 48 }}>
          {sale?.date != null ? comandaDate(sale.date) : 'Comanda'}
        </Text>
      </View>
    </View>
  );

  if (!sale) {
    return (
      <View style={{ gap: spacing[4] }}>
        {header}
        <View style={[styles.empty, { backgroundColor: tile, borderRadius: radius }]}>
          {data.loading ? (
            <ActivityIndicator color={c.textSecondary} />
          ) : (
            <Icon name="receipt-outline" size={44} color={c.textTertiary} />
          )}
          <Text variant="body" tone="secondary" style={styles.emptyText}>
            {data.loading
              ? 'Lendo as vendas do Kyte…'
              : (data.error ?? 'Nenhuma venda para este cliente no Kyte.')}
          </Text>
        </View>
      </View>
    );
  }

  const shown = sale.items.slice(0, MAX_ITEMS);
  const hidden = sale.items.length - shown.length;
  const line = { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.separator };

  return (
    <View style={{ gap: spacing[4] }}>
      {header}
      {/* Resumo: total e pagamento à esquerda, número da comanda e vendedor à direita. */}
      <View style={[styles.summary, { backgroundColor: tile, borderRadius: radius }]}>
        <View style={{ flex: 1, minWidth: 0, gap: spacing[1] }}>
          <Text variant="largeTitle" numberOfLines={1} style={{ fontSize: 60, lineHeight: 68 }}>
            {brl(sale.total)}
          </Text>
          {sale.payment ? (
            <View style={styles.payment}>
              <Icon
                name={PAYMENT_ICON[paymentKind(sale.payment)]}
                size={34}
                color={c.textSecondary}
              />
              <Text variant="body" numberOfLines={1} style={{ fontSize: 30, lineHeight: 36 }}>
                {sale.payment}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2, maxWidth: '45%' }}>
          <Text variant="title" style={{ fontSize: 36, lineHeight: 44 }}>
            #{sale.number}
          </Text>
          {sale.seller ? (
            <Text
              variant="body"
              tone="secondary"
              numberOfLines={1}
              style={{ fontSize: 24, lineHeight: 30 }}
            >
              {sale.seller}
            </Text>
          ) : null}
        </View>
      </View>
      {/* Itens: quantidade, nome e valor, como a aba "Itens" da comanda. */}
      {shown.length > 0 && (
        <View style={[styles.group, { backgroundColor: tile, borderRadius: radius }]}>
          {shown.map((it, i) => (
            <View
              key={`${it.name}-${it.qty}-${it.total}`}
              style={[styles.item, i > 0 && line]}
              accessibilityLabel={`${fmtQty(it.qty)} ${it.name}, ${brl(it.total)}`}
            >
              <Text variant="body" tone="secondary" style={styles.qty}>
                {fmtQty(it.qty)} x
              </Text>
              <Text
                variant="headline"
                numberOfLines={1}
                style={{ fontSize: 28, lineHeight: 34, flex: 1 }}
              >
                {it.name}
              </Text>
              <Text variant="body" style={{ fontSize: 28, lineHeight: 34 }}>
                {brl(it.total)}
              </Text>
            </View>
          ))}
          {hidden > 0 && (
            <View style={[styles.item, line]}>
              <Text variant="body" tone="secondary" style={{ fontSize: 24, lineHeight: 30 }}>
                + {hidden} {hidden === 1 ? 'item' : 'itens'}
              </Text>
            </View>
          )}
        </View>
      )}
      <Touchable
        accessibilityRole="button"
        accessibilityLabel={`Ver a comanda ${sale.number} no Kyte`}
        onPress={() => openInKyte(sale)}
        style={[styles.kyte, { backgroundColor: tile, borderRadius: radius }]}
      >
        {/* Logo do tamanho da letra (32 px) para ficar alinhado ao texto. */}
        <KyteLogo size={40} />
        <Text variant="headline" style={{ fontSize: 32, lineHeight: 38, color: c.accent }}>
          Ver no Kyte
        </Text>
      </Touchable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
  },
  payment: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  group: { overflow: 'hidden' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    minHeight: 72,
  },
  qty: { fontSize: 28, lineHeight: 34, minWidth: 72 },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
    paddingVertical: spacing[8],
    paddingHorizontal: spacing[5],
  },
  emptyText: { fontSize: 26, lineHeight: 32, textAlign: 'center' },
  kyte: {
    height: 96,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
  },
});
