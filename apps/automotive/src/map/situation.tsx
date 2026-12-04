import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import {
  brl,
  comandaDate,
  customerFor,
  customerSituation,
  itemsLine,
  type KyteSale,
  type OpenSale,
  salesForCustomer,
} from '../kyte/model';
import { useAccountPayments, useKyteList } from '../kyte/store';
import type { MockClient } from '../mocks/data';
import { spacing, useColors } from '../theme';
import { Icon, IconButton, Text, Touchable } from '../ui/primitives';

export const money = (cents: number) => brl(cents / 100);

/**
 * "Situação" no cartão do cliente do Mapa (celular e multimídia), no lugar de "Última venda" e
 * "Histórico" (pedido do usuário em 01/12/2026): quanto o cliente deve e por quê.
 *
 * - O valor vem da CONTA do Kyte (saldo do cliente). Sem o saldo, é estimado pelas vendas fiado.
 * - Embaixo, as vendas em aberto que explicam a dívida, cada uma com a observação da venda,
 *   onde a Brasil Cosméticos anota as parcelas ("3x de R$ 200,00…"). Tocar abre a comanda.
 * - Só lê o que o app já tem do Kyte (lista em memória); a conta é feita uma vez por troca.
 */
export function Situation({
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
  /**
   * Volta para o cliente (seta "<" com o título). Só na multimídia, onde a Situação cobre o
   * botão; no celular o próprio botão "Situação" fecha (pedido do usuário em 01/12/2026).
   */
  onClose?: () => void;
}) {
  const c = useColors();
  const { situation, loading, error, openInKyte } = useCustomerSituation(client);

  const header = onClose ? (
    <View style={styles.header}>
      <IconButton
        icon="chevron-back"
        size={72}
        iconSize={38}
        variant="gray"
        accessibilityLabel="Voltar para o cliente"
        onPress={onClose}
      />
      <Text
        variant="title"
        numberOfLines={1}
        style={{ flex: 1, minWidth: 0, fontSize: 40, lineHeight: 48 }}
      >
        Situação
      </Text>
    </View>
  ) : null;

  if (loading) {
    return (
      <View style={{ gap: spacing[4] }}>
        {header}
        <View style={[styles.empty, { backgroundColor: tile, borderRadius: radius }]}>
          <ActivityIndicator color={c.textSecondary} />
          <Text variant="body" tone="secondary" style={styles.emptyText}>
            Lendo a conta do cliente no Kyte…
          </Text>
        </View>
      </View>
    );
  }

  const { owesCents, creditCents, estimated, open, notes } = situation;
  const owes = owesCents > 0;
  const status = owes ? 'Deve' : creditCents > 0 ? 'Tem crédito de' : 'Em dia';
  const caption = owes
    ? open.length === 0
      ? 'Saldo da Conta do Kyte'
      : open.length === 1
        ? 'De 1 venda em aberto'
        : `De ${open.length} vendas em aberto`
    : creditCents > 0
      ? 'Saldo a favor na Conta do Kyte'
      : 'Nada em aberto na Conta do Kyte';

  return (
    <View style={{ gap: spacing[4] }}>
      {header}
      {/* Quanto deve: o número grande; embaixo, de quantas vendas vem. */}
      <View
        accessibilityLabel={`${status} ${owes ? money(owesCents) : creditCents > 0 ? money(creditCents) : ''}`}
        style={[styles.summary, { backgroundColor: tile, borderRadius: radius }]}
      >
        <Text variant="headline" tone="secondary" style={{ fontSize: 28, lineHeight: 34 }}>
          {status}
        </Text>
        {owes || creditCents > 0 ? (
          <Text
            variant="largeTitle"
            numberOfLines={1}
            style={{
              fontSize: 60,
              lineHeight: 68,
              color: owes ? c.danger : c.success,
            }}
          >
            {money(owes ? owesCents : creditCents)}
          </Text>
        ) : (
          <View style={styles.okRow}>
            <Icon name="checkmark-circle" size={52} color={c.success} />
            <Text variant="largeTitle" style={{ fontSize: 52, lineHeight: 60 }}>
              Sem dívidas
            </Text>
          </View>
        )}
        <Text variant="body" tone="secondary" style={{ fontSize: 26, lineHeight: 32 }}>
          {estimated ? `${caption} · calculado pelas vendas fiado` : caption}
        </Text>
      </View>

      {open.length > 0 && (
        <>
          <Text variant="headline" tone="secondary" style={styles.section}>
            Por que deve
          </Text>
          {open.map((o) => (
            <SaleTile
              key={o.sale.id || o.sale.number}
              item={o}
              tile={tile}
              radius={radius}
              onPress={() => openInKyte(o.sale)}
            />
          ))}
        </>
      )}
      {owes && open.length === 0 && (
        <View style={[styles.empty, { backgroundColor: tile, borderRadius: radius }]}>
          <Text variant="body" tone="secondary" style={styles.emptyText}>
            {error ?? 'O Kyte não mostrou vendas fiado deste cliente.'}
          </Text>
        </View>
      )}
      {notes.length > 0 && (
        <>
          <Text variant="headline" tone="secondary" style={styles.section}>
            Outras vendas com observação
          </Text>
          {notes.map((o) => (
            <SaleTile
              key={o.sale.id || o.sale.number}
              item={o}
              tile={tile}
              radius={radius}
              onPress={() => openInKyte(o.sale)}
            />
          ))}
        </>
      )}
    </View>
  );
}

/** Uma venda: data, número, quanto falta, itens, parcelas e a observação inteira. */
function SaleTile({
  item,
  tile,
  radius,
  onPress,
}: {
  item: OpenSale;
  tile: string;
  radius: number;
  onPress: () => void;
}) {
  const c = useColors();
  const { sale, openCents, note, installments } = item;
  const totalCents = Math.round((sale.total ?? 0) * 100);
  const partial = openCents > 0 && openCents < totalCents;
  const items = itemsLine(sale.items);
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={`Venda ${sale.number}, abrir a comanda no Kyte`}
      scaleTo={0.98}
      onPress={onPress}
      style={[styles.sale, { backgroundColor: tile, borderRadius: radius }]}
    >
      <View style={styles.saleTop}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="headline" numberOfLines={1} style={{ fontSize: 30, lineHeight: 36 }}>
            {sale.date != null ? comandaDate(sale.date) : 'Venda'}
          </Text>
          <Text
            variant="body"
            tone="secondary"
            numberOfLines={1}
            style={{ fontSize: 24, lineHeight: 30 }}
          >
            {[sale.number ? `#${sale.number}` : '', sale.payment].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text variant="title" style={{ fontSize: 34, lineHeight: 42 }}>
            {money(openCents > 0 ? openCents : totalCents)}
          </Text>
          {partial ? (
            <Text variant="body" tone="secondary" style={{ fontSize: 22, lineHeight: 28 }}>
              falta, de {money(totalCents)}
            </Text>
          ) : null}
        </View>
        <Icon name="chevron-forward" size={32} color={c.textTertiary} />
      </View>
      {items ? (
        <Text variant="body" tone="secondary" numberOfLines={2} style={styles.items}>
          {items}
        </Text>
      ) : null}
      {note ? (
        <View style={[styles.note, { borderTopColor: c.separator }]}>
          <View style={styles.noteHead}>
            <Icon name="document-text-outline" size={30} color={c.accent} />
            <Text variant="headline" tone="accent" style={{ fontSize: 26, lineHeight: 32 }}>
              {installments ? `Observação · ${installments}x` : 'Observação'}
            </Text>
          </View>
          <Text variant="body" style={{ fontSize: 28, lineHeight: 36 }}>
            {note}
          </Text>
        </View>
      ) : null}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  summary: {
    gap: spacing[1],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
  },
  okRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  section: { fontSize: 26, lineHeight: 32, paddingHorizontal: spacing[2] },
  sale: {
    gap: spacing[2],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
  },
  saleTop: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  items: { fontSize: 24, lineHeight: 30 },
  note: {
    marginTop: spacing[1],
    paddingTop: spacing[3],
    gap: spacing[2],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  noteHead: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
    paddingVertical: spacing[8],
    paddingHorizontal: spacing[5],
  },
  emptyText: { fontSize: 26, lineHeight: 32, textAlign: 'center' },
});

/**
 * Dados da Situação de um cliente (quanto deve e por quê), lidos do que o app já tem do Kyte.
 * Usado pelo cartão do celular e pela ilha dinâmica da multimídia.
 */
export function useCustomerSituation(client: MockClient) {
  const router = useRouter();
  const sales = useKyteList('sale');
  const customers = useKyteList('customer');
  const payments = useAccountPayments();
  const kyteCustomer = useMemo(
    () => customerFor(customers.list ?? [], client),
    [customers.list, client],
  );
  const who = useMemo(
    () => ({
      name: kyteCustomer?.name ?? client.name,
      tradeName: client.tradeName,
      phone: client.phone || kyteCustomer?.phone,
    }),
    [kyteCustomer, client],
  );
  const situation = useMemo(
    () => customerSituation(sales.list ?? [], payments, who, kyteCustomer?.balance ?? null),
    [sales.list, payments, who, kyteCustomer],
  );
  const loading = (sales.loading && !sales.list) || (customers.loading && !customers.list);
  /** Última venda para o cliente (comanda da aba do Mapa no celular). */
  const lastSale = useMemo(
    () => salesForCustomer(sales.list ?? [], who, 1)[0] ?? null,
    [sales.list, who],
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
  return { situation, lastSale, loading, error: sales.error ?? null, openInKyte };
}
