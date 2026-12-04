import { useMemo, useState } from 'react';
import { ScrollView, SectionList, View } from 'react-native';
import { useCornerFooter, useTabBarSpace } from '../../layout/form-factor';
import { Touchable } from '../../ui/primitives';
import {
  brl,
  filterSales,
  groupSalesByDay,
  type KyteSale,
  NO_SALE_FILTER,
  PAYMENT_KINDS,
  type PaymentKind,
  SALE_PERIODS,
  type SaleFilter,
  salesTotal,
} from '../model';
import { FooterBar, KIcon, KY, SearchField, State, Text, useKySize } from '../ui';
import { SaleRow } from './history';
import { useKyteNav } from './nav';

/**
 * Aba VENDAS da ficha do cliente: todo o histórico de vendas para ele, como no Kyte (vídeo do
 * usuário de 03/12/2026) — busca, filtro (período, forma de pagamento, só canceladas), dias com
 * a soma de cada um e, no rodapé, o total do período. Tocar numa venda abre a venda.
 */
export function CustomerSales({ sales }: { sales: KyteSale[] }) {
  const s = useKySize();
  const nav = useKyteNav();
  const tabSpace = useTabBarSpace();
  const [filter, setFilter] = useState<SaleFilter>(NO_SALE_FILTER);
  const [editing, setEditing] = useState(false);

  const rows = useMemo(() => filterSales(sales, filter), [sales, filter]);
  const days = useMemo(() => groupSalesByDay(rows), [rows]);
  const sum = salesTotal(rows);
  const active = filter.period !== 'tudo' || filter.payments.length > 0 || filter.canceledOnly;
  const periodLabel = SALE_PERIODS.find((p) => p.key === filter.period)?.label ?? '';

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: s.pad,
          paddingBottom: 6,
        }}
      >
        <SearchField
          value={filter.query}
          onChange={(query) => setFilter((f) => ({ ...f, query }))}
          placeholder="Item, cliente ou código"
          style={{ flex: 1 }}
        />
        <Touchable
          onPress={() => setEditing(true)}
          accessibilityLabel="Filtrar vendas"
          style={{
            width: s.phone ? 76 : 100,
            height: s.phone ? 76 : 100,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: active ? KY.green : '#E4E8ED',
          }}
        >
          <KIcon name="options-outline" size={s.icon} color={active ? '#FFFFFF' : KY.ink} />
        </Touchable>
      </View>
      <SectionList
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        sections={days}
        keyExtractor={(v) => v.id || v.number}
        initialNumToRender={12}
        windowSize={7}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: s.pad, paddingBottom: 18 }}
        ListEmptyComponent={
          <State
            empty={
              active || filter.query
                ? 'Nenhuma venda deste cliente com esse filtro.'
                : 'Nenhuma venda deste cliente nas vendas lidas do Kyte.'
            }
          />
        }
        renderSectionHeader={({ section }) => (
          <View style={{ paddingTop: 18, paddingBottom: 10 }}>
            <Text size={s.row} weight="semibold">
              {section.title}
            </Text>
            <Text size={s.sub} weight="medium" color={KY.faint}>
              {section.count} {section.count === 1 ? 'venda' : 'vendas'}, {brl(section.total)}
            </Text>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) => (
          <SaleRow v={item} onOpen={() => nav.open({ type: 'sale', id: item.id })} />
        )}
      />
      <FooterBar>
        <KIcon name="calendar-outline" size={s.icon + 6} color="#FFFFFF" />
        <View style={{ width: 2, height: 54, backgroundColor: 'rgba(255,255,255,.2)' }} />
        <View style={{ flex: 1 }}>
          <Text size={s.sub} weight="bold" color="#FFFFFF">
            {filter.canceledOnly ? `${periodLabel} · canceladas` : periodLabel}
          </Text>
          <Text size={s.sub} color="#FFFFFF">
            {brl(sum.total)} em {sum.count} {sum.count === 1 ? 'venda' : 'vendas'}
          </Text>
        </View>
      </FooterBar>
      {editing && (
        <FilterPanel
          value={filter}
          bottom={tabSpace}
          onClose={() => setEditing(false)}
          onApply={(f) => {
            setFilter((cur) => ({ ...f, query: cur.query }));
            setEditing(false);
          }}
        />
      )}
    </View>
  );
}

function FilterPanel({
  value,
  bottom,
  onClose,
  onApply,
}: {
  value: SaleFilter;
  bottom: number;
  onClose: () => void;
  onApply: (f: SaleFilter) => void;
}) {
  const s = useKySize();
  const [draft, setDraft] = useState(value);
  const cols = 2;
  // Multimídia: período e pagamento lado a lado; o botão fica no rodapé, à direita do menu.
  const corner = useCornerFooter();
  const cell = { width: `${100 / cols}%` as const, padding: 5 };
  const toggle = (k: PaymentKind) =>
    setDraft((d) => ({
      ...d,
      payments: d.payments.includes(k) ? d.payments.filter((x) => x !== k) : [...d.payments, k],
    }));
  const option = (label: string, on: boolean, onPress: () => void, check = false) => (
    <Touchable
      onPress={onPress}
      accessibilityRole={check ? 'checkbox' : 'button'}
      accessibilityState={check ? { checked: on } : { selected: on }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: s.phone ? 72 : 92,
        paddingHorizontal: 20,
        borderRadius: 14,
        backgroundColor: on && !check ? KY.green : KY.card,
        borderWidth: 1,
        borderColor: on ? KY.green : KY.line,
      }}
    >
      {check && (
        <KIcon
          name={on ? 'checkbox' : 'square-outline'}
          size={s.icon - 4}
          color={on ? KY.greenInk : KY.faint}
        />
      )}
      <Text size={s.sub} weight="medium" color={on && !check ? '#FFFFFF' : KY.ink} lines={1}>
        {label}
      </Text>
    </Touchable>
  );
  const title = (t: string) => (
    <Text size={s.row} weight="semibold" style={{ marginTop: 18, marginBottom: 8 }}>
      {t}
    </Text>
  );
  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        backgroundColor: KY.bg,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: s.pad,
          paddingVertical: 10,
          gap: 16,
        }}
      >
        <Touchable onPress={onClose} accessibilityLabel="Fechar filtros">
          <KIcon name="close" size={s.icon} color={KY.ink} />
        </Touchable>
        <Text size={s.title} weight="semibold" style={{ flex: 1 }}>
          Filtros
        </Text>
        <Touchable onPress={() => setDraft(NO_SALE_FILTER)} accessibilityLabel="Limpar filtros">
          <Text size={s.sub} weight="semibold" color={KY.greenInk}>
            Limpar
          </Text>
        </Touchable>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: s.pad, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: s.phone ? 'column' : 'row', gap: s.phone ? 0 : 32 }}>
          <View style={{ flex: s.phone ? undefined : 1 }}>
            {title('Período')}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -5 }}>
              {SALE_PERIODS.map((p) => (
                <View key={p.key} style={cell}>
                  {option(p.label, draft.period === p.key, () =>
                    setDraft((d) => ({ ...d, period: p.key })),
                  )}
                </View>
              ))}
            </View>
          </View>
          <View style={{ flex: s.phone ? undefined : 1 }}>
            {title('Forma de pagamento')}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -5 }}>
              {PAYMENT_KINDS.map((p) => (
                <View key={p.key} style={cell}>
                  {option(p.label, draft.payments.includes(p.key), () => toggle(p.key), true)}
                </View>
              ))}
            </View>
            <View style={{ marginTop: 18 }}>
              {option(
                'Somente vendas canceladas',
                draft.canceledOnly,
                () => setDraft((d) => ({ ...d, canceledOnly: !d.canceledOnly })),
                true,
              )}
            </View>
          </View>
        </View>
      </ScrollView>
      <View
        style={
          corner
            ? {
                marginLeft: corner.left,
                marginRight: s.pad,
                marginBottom: corner.bottom,
                paddingTop: 10,
              }
            : { paddingHorizontal: s.pad, paddingTop: 10, paddingBottom: bottom + 10 }
        }
      >
        <Touchable
          onPress={() => onApply(draft)}
          style={{
            height: corner ? corner.height : s.phone ? 84 : 100,
            borderRadius: 18,
            backgroundColor: KY.green,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text size={s.row} weight="semibold" color="#FFFFFF">
            Aplicar filtro
          </Text>
        </Touchable>
      </View>
    </View>
  );
}
