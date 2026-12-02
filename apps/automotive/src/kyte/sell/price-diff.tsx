import { type PriceDifference, priceDifferences } from '@goclient/core';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { Touchable } from '../../ui/primitives';
import { salesForCustomer } from '../model';
import { useKyteList } from '../store';
import { KIcon, KY, Text, useKySize } from '../ui';
import { brlCents, type Cart } from './cart';
import { inner, KyteButton, SheetCard } from './parts';

/**
 * Diferencial (pedido do usuário em 29/11/2026): ao vender no nome de um cliente, avisa os
 * produtos do carrinho em que ele paga um valor diferente do preço cadastrado e pergunta se
 * quer usar esse valor nesta venda. A regra (compra mais recente do produto) está em
 * `priceDifferences` (`packages/core/src/pricing.ts`, com testes).
 */

/** Diferenças do carrinho atual (vazio sem cliente ou sem histórico diferente). */
export function usePriceDifferences(cart: Cart): PriceDifference[] {
  const sales = useKyteList('sale');
  const customer = cart.customer;
  const history = useMemo(
    () =>
      customer
        ? salesForCustomer(
            sales.list ?? [],
            { name: customer.name, phone: customer.phone },
            Number.POSITIVE_INFINITY,
          )
        : [],
    [sales.list, customer],
  );
  return useMemo(() => priceDifferences(cart.lines, history), [cart.lines, history]);
}

/** Chave da decisão já tomada (cliente + produto + valor), para não perguntar de novo. */
export const diffKey = (customer: string, d: PriceDifference) =>
  `${customer}|${d.name}|${d.paidCents}`;

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

const shortDate = (ms: number) =>
  new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');

/** Pergunta: "O Claudio paga diferente em 1 produto" → Aplicar valores / Manter preço padrão. */
export function PriceDiffSheet({
  customer,
  diffs,
  onApply,
  onKeep,
}: {
  customer: string;
  diffs: PriceDifference[];
  onApply: () => void;
  onKeep: () => void;
}) {
  const s = useKySize();
  // Mesmos números do SheetCard: as peças de dentro seguem a borda concêntrica.
  const R = s.phone ? 40 : 44;
  const pad = s.phone ? 25 : 32;
  const groupR = inner(R, pad);
  const rowPad = s.phone ? 20 : 26;
  const rowV = s.phone ? 18 : 22;
  const n = diffs.length;
  // Muitos produtos (01/12/2026): o card fica num tamanho só e a lista rola por dentro, para
  // não passar da tela na multimídia. Mostra 3 linhas e meia (4 e meia no celular): a linha
  // cortada mostra que tem mais embaixo.
  const rowH = rowV * 2 + s.body * 1.22 + 2 + s.small * 1.22 + 1;
  const visible = s.phone ? 4 : 3;
  const scroll = n > visible;
  return (
    <SheetCard onClose={onKeep}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View
          style={{
            width: s.phone ? 52 : 64,
            height: s.phone ? 52 : 64,
            borderRadius: s.phone ? 16 : 20,
            backgroundColor: '#E3F8F2',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <KIcon name="pricetags-outline" size={s.icon - 4} color={KY.greenInk} />
        </View>
        <Text size={s.sub} weight="semibold" color={KY.greenInk}>
          Diferencial
        </Text>
      </View>
      <Text size={s.big} weight="bold" style={{ marginTop: 6 }}>
        {firstName(customer)} paga diferente {n === 1 ? 'neste produto' : `em ${n} produtos`}
      </Text>
      <Text size={s.body} color={KY.sub} style={{ marginBottom: 10 }}>
        {n === 1 ? 'Quer usar esse valor nessa venda?' : 'Quer usar esses valores nessa venda?'}
      </Text>
      <View
        style={{
          borderRadius: groupR,
          borderWidth: 1,
          borderColor: KY.line,
          backgroundColor: KY.chip,
          overflow: 'hidden',
          marginBottom: 14,
          height: scroll ? Math.round(rowH * (visible + 0.5)) : undefined,
        }}
      >
        <ScrollView
          showsHorizontalScrollIndicator={false}
          scrollEnabled={scroll}
          nestedScrollEnabled
          showsVerticalScrollIndicator={scroll}
          bounces={false}
        >
          {diffs.map((d, i) => (
            <View
              key={d.name}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                paddingHorizontal: rowPad,
                paddingVertical: rowV,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: KY.line,
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text size={s.body} weight="semibold" lines={1}>
                  {d.name}
                </Text>
                <Text size={s.small} color={KY.sub} lines={1}>
                  {d.times > 1
                    ? `Mesmo valor nas últimas ${d.times} compras`
                    : `Última compra em ${shortDate(d.date)}`}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <Text
                  size={s.small}
                  color={KY.faint}
                  style={{ textDecorationLine: 'line-through' }}
                >
                  {brlCents(d.listCents)}
                </Text>
                <Text
                  size={s.body}
                  weight="bold"
                  color={d.paidCents < d.listCents ? KY.greenInk : KY.ink}
                >
                  {brlCents(d.paidCents)}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <KyteButton label="Manter padrão" outline flex onPress={onKeep} />
        <KyteButton label={n === 1 ? 'Aplicar valor' : 'Aplicar valores'} flex onPress={onApply} />
      </View>
    </SheetCard>
  );
}

/** Linha no topo do Carrinho depois de "Manter padrão": um toque pergunta de novo. */
export function PriceDiffBanner({
  customer,
  diffs,
  onPress,
}: {
  customer: string;
  diffs: PriceDifference[];
  onPress: () => void;
}) {
  const s = useKySize();
  const n = diffs.length;
  return (
    <Touchable
      onPress={onPress}
      scaleTo={0.98}
      accessibilityLabel="Ver os preços diferenciados do cliente"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: s.phone ? 96 : 116,
        paddingHorizontal: s.pad,
        backgroundColor: KY.card,
        borderBottomWidth: 1,
        borderBottomColor: KY.line,
      }}
    >
      <KIcon name="pricetags-outline" size={s.icon - 4} color={KY.greenInk} />
      <Text size={s.sub} weight="medium" lines={1} style={{ flex: 1 }}>
        {firstName(customer)} paga diferente em {n} {n === 1 ? 'produto' : 'produtos'}
      </Text>
      <Text size={s.sub} weight="semibold" color={KY.greenInk}>
        Ver
      </Text>
      <KIcon name="chevron-forward" size={s.icon - 8} color={KY.faint} />
    </Touchable>
  );
}
