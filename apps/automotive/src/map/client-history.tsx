import { useRouter } from 'expo-router';
import { type ReactNode, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { brl, dayLabel, fmtQty, hhmm, type KyteSale, salesForCustomer } from '../kyte/model';
import { useKyteList } from '../kyte/store';
import type { MockClient } from '../mocks/data';
import { spacing, useColors } from '../theme';
import { Swap } from '../ui/motion';
import { Icon, IconButton, Text, Touchable } from '../ui/primitives';

/** Quantas vendas a lista mostra e quantos itens a venda mostra antes de "Ver mais". */
const MAX_SALES = 4;
const MAX_ITEMS = 5;

/**
 * Histórico do cliente no cartão de destino do Mapa (multimídia), no lugar do antigo "Ligar"
 * (pedido do usuário em 29/11/2026): as últimas vendas do Kyte para aquele cliente; tocar numa
 * venda mostra os detalhes dela, e "Ver mais" abre o Histórico do Kyte já filtrado no cliente.
 */
export function ClientHistory({
  client,
  tile,
  radius,
  onClose,
}: {
  client: MockClient;
  /** Fundo dos blocos internos (o mesmo dos botões do cartão). */
  tile: string;
  radius: number;
  onClose: () => void;
}) {
  const c = useColors();
  const router = useRouter();
  const data = useKyteList('sale');
  const sales = useMemo(
    () => salesForCustomer(data.list ?? [], client, MAX_SALES),
    [data.list, client],
  );
  const [openId, setOpenId] = useState<string | null>(null);
  const open = sales.find((s) => s.id === openId) ?? null;

  const more = (sale?: KyteSale) =>
    router.replace({
      pathname: '/kyte',
      params: {
        secao: 'historico',
        cliente: sale?.customer?.name ?? sales[0]?.customer?.name ?? client.tradeName,
        ...(sale ? { venda: sale.id } : {}),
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
        accessibilityLabel={open ? 'Voltar para as vendas' : 'Voltar para o destino'}
        onPress={() => (open ? setOpenId(null) : onClose())}
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="headline" tone="secondary" style={{ fontSize: 28, lineHeight: 34 }}>
          {open ? `Venda #${open.number}` : 'Histórico'}
        </Text>
        <Text variant="title" numberOfLines={1} style={{ fontSize: 40, lineHeight: 48 }}>
          {client.tradeName || client.name}
        </Text>
      </View>
    </View>
  );

  const moreButton = (sale?: KyteSale) => (
    <Touchable
      accessibilityRole="button"
      onPress={() => more(sale)}
      style={[styles.more, { backgroundColor: tile, borderRadius: radius }]}
    >
      <Text variant="headline" style={{ fontSize: 32, lineHeight: 38, color: c.accent }}>
        Ver mais no Kyte
      </Text>
      <Icon name="chevron-forward" size={34} color={c.accent} />
    </Touchable>
  );

  let list: ReactNode;
  if (data.loading)
    list = (
      <View style={[styles.empty, { backgroundColor: tile, borderRadius: radius }]}>
        <ActivityIndicator color={c.textSecondary} />
        <Text variant="body" tone="secondary" style={styles.emptyText}>
          Lendo as vendas do Kyte…
        </Text>
      </View>
    );
  else if (!sales.length)
    list = (
      <View style={[styles.empty, { backgroundColor: tile, borderRadius: radius }]}>
        <Icon name="receipt-outline" size={44} color={c.textTertiary} />
        <Text variant="body" tone="secondary" style={styles.emptyText}>
          {data.error ?? 'Nenhuma venda para este cliente no Kyte.'}
        </Text>
      </View>
    );
  else
    list = (
      <View style={[styles.group, { backgroundColor: tile, borderRadius: radius }]}>
        {sales.map((s, i) => (
          <Touchable
            key={s.id}
            accessibilityRole="button"
            accessibilityLabel={`Venda ${s.number}, ${brl(s.total)}`}
            onPress={() => setOpenId(s.id)}
            scaleTo={0.98}
            style={[
              styles.row,
              i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.separator },
            ]}
          >
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text variant="headline" numberOfLines={1} style={{ fontSize: 30, lineHeight: 36 }}>
                {s.date != null ? dayLabel(s.date) : `Venda #${s.number}`}
              </Text>
              <Text
                variant="body"
                tone="secondary"
                numberOfLines={1}
                style={{ fontSize: 24, lineHeight: 30 }}
              >
                {[
                  s.date != null ? hhmm(s.date) : '',
                  s.items.length === 1
                    ? `${fmtQty(s.items[0]?.qty ?? 1)}x ${s.items[0]?.name ?? ''}`
                    : `${s.items.length} itens`,
                  s.payment,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            <Text variant="headline" style={{ fontSize: 30, lineHeight: 36 }}>
              {brl(s.total)}
            </Text>
            <Icon name="chevron-forward" size={32} color={c.textTertiary} />
          </Touchable>
        ))}
      </View>
    );

  return (
    <View style={{ gap: spacing[4] }}>
      {header}
      <Swap id={open ? open.id : 'list'} index={open ? 1 : 0}>
        {open ? (
          <View style={{ gap: spacing[4] }}>
            <SaleCard sale={open} tile={tile} radius={radius} />
            {moreButton(open)}
          </View>
        ) : (
          <View style={{ gap: spacing[4] }}>
            {list}
            {moreButton()}
          </View>
        )}
      </Swap>
    </View>
  );
}

/** Detalhes de uma venda: quando, como pagou, os itens e o total. */
function SaleCard({ sale, tile, radius }: { sale: KyteSale; tile: string; radius: number }) {
  const c = useColors();
  const shown = sale.items.slice(0, MAX_ITEMS);
  const hidden = sale.items.length - shown.length;
  const line = { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.separator };
  return (
    <View style={[styles.group, { backgroundColor: tile, borderRadius: radius }]}>
      <View style={styles.saleTop}>
        <Text variant="body" tone="secondary" style={{ fontSize: 26, lineHeight: 32, flex: 1 }}>
          {sale.date != null ? `${dayLabel(sale.date)} · ${hhmm(sale.date)}` : 'Sem data'}
        </Text>
        <Text variant="body" tone="secondary" style={{ fontSize: 26, lineHeight: 32 }}>
          {sale.payment}
        </Text>
      </View>
      {shown.map((it) => (
        <View key={`${it.name}-${it.qty}-${it.total}`} style={[styles.item, line]}>
          <Text variant="body" style={{ fontSize: 26, lineHeight: 32, minWidth: 56 }}>
            {fmtQty(it.qty)}x
          </Text>
          <Text variant="body" numberOfLines={1} style={{ fontSize: 26, lineHeight: 32, flex: 1 }}>
            {it.name}
          </Text>
          <Text variant="body" tone="secondary" style={{ fontSize: 26, lineHeight: 32 }}>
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
      <View style={[styles.item, line]}>
        <Text variant="headline" style={{ fontSize: 32, lineHeight: 38, flex: 1 }}>
          Total
        </Text>
        <Text variant="title" style={{ fontSize: 38, lineHeight: 46 }}>
          {brl(sale.total)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  group: { overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    minHeight: 104,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
  },
  saleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    minHeight: 64,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
    paddingVertical: spacing[8],
    paddingHorizontal: spacing[5],
  },
  emptyText: { fontSize: 26, lineHeight: 32, textAlign: 'center' },
  more: {
    height: 96,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
});
