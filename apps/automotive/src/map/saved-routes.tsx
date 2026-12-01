import { can } from '@goclient/core';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePhone } from '../layout/form-factor';
import type { MockClient } from '../mocks/data';
import { concentric, spacing, useColors } from '../theme';
import { Swap } from '../ui/motion';
import { Icon, type IconName, Text, Touchable } from '../ui/primitives';
import { RouteQueue } from './route-queue';
import { type SavedRoute, savedRouteIds, useStops } from './stops';

/**
 * Regra 3 (`can()` em `@goclient/core`): rotas são montadas só no celular. A multimídia só
 * lista e começa as rotas já montadas. A API aplica a mesma regra.
 */
export function useCanBuildRoutes(): boolean {
  const phone = usePhone();
  return can(
    { role: 'seller', platform: phone ? 'mobile' : 'automotive', channel: 'manual' },
    'route',
    'create',
  ).allowed;
}

/** Tom das opções: tudo no azul do app (círculo azul translúcido e ícone azul), em harmonia. */
export function useTint() {
  const c = useColors();
  return {
    soft: c.mode === 'dark' ? 'rgba(10,132,255,0.2)' : 'rgba(0,122,255,0.12)',
    ink: c.accent,
    group: c.mode === 'dark' ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
  };
}

/**
 * Linha de opção no estilo dos cartões do Apple Maps: ícone em círculo, título, legenda e
 * seta. `big` = multimídia (linha de 168, ícone de 96).
 */
export function OptionRow({
  icon,
  title,
  sub,
  onPress,
  big,
  first,
  strong,
}: {
  icon: IconName;
  title: string;
  sub?: string;
  onPress: () => void;
  big: boolean;
  first?: boolean;
  /** Ação principal: círculo azul cheio com ícone branco. */
  strong?: boolean;
}) {
  const c = useColors();
  const t = useTint();
  const dot = big ? 88 : 72;
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      scaleTo={0.98}
      style={[
        styles.row,
        { minHeight: big ? 168 : 116 },
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.separator },
      ]}
    >
      <View
        style={[
          styles.dot,
          {
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            backgroundColor: strong ? t.ink : t.soft,
          },
        ]}
      >
        <Icon name={icon} size={big ? 46 : 36} color={strong ? '#FFFFFF' : t.ink} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text
          variant="headline"
          numberOfLines={1}
          style={big ? { fontSize: 32, lineHeight: 38 } : { fontSize: 29, lineHeight: 35 }}
        >
          {title}
        </Text>
        {sub ? (
          <Text
            variant="callout"
            tone="secondary"
            numberOfLines={1}
            style={big ? { fontSize: 26, lineHeight: 32 } : { fontSize: 25, lineHeight: 31 }}
          >
            {sub}
          </Text>
        ) : null}
      </View>
      <Icon name="chevron-forward" size={30} color={c.textTertiary} />
    </Touchable>
  );
}

/** Grupo das linhas (raio concêntrico com o cartão em volta). */
export function OptionGroup({
  children,
  outerRadius,
  outerPadding,
}: {
  children: React.ReactNode;
  outerRadius: number;
  outerPadding: number;
}) {
  const t = useTint();
  return (
    <View
      style={[
        styles.group,
        { backgroundColor: t.group, borderRadius: concentric(outerRadius, outerPadding) },
      ]}
    >
      {children}
    </View>
  );
}

/**
 * "Rotas": no celular, "Montar nova rota" + as rotas montadas; na multimídia, só as rotas
 * montadas. Tocar numa rota abre "Começar rota?" (a fila de destinos, que pode mudar de
 * ordem) e "Ir" começa a rota (pedido de 29/11/2026).
 */
export function SavedRoutes({
  onBuild,
  onStart,
  initialPick,
  onPickChange,
  outerRadius,
  outerPadding,
}: {
  /** Só no celular (Regra 3). */
  onBuild?: () => void;
  /** Chamado depois de "Ir" (ex.: a busca da multimídia se fecha). */
  onStart?: () => void;
  /** Abre já em "Começar rota?" desta rota. */
  initialPick?: string;
  /** Avisa quando "Começar rota?" abre ou fecha (a busca esconde o próprio "Voltar"). */
  onPickChange?: (picked: boolean) => void;
  outerRadius: number;
  outerPadding: number;
}) {
  const stops = useStops();
  const [pick, setPick] = useState<string | null>(initialPick ?? null);
  const route = pick ? stops.saved.find((r) => r.id === pick) : undefined;
  // biome-ignore lint/correctness/useExhaustiveDependencies: avisa só quando a escolha muda
  useEffect(() => onPickChange?.(!!route), [!!route]);
  return (
    <Swap id={route ? route.id : 'list'} dir={route ? 1 : -1} style={{ gap: spacing[5] }}>
      {route ? (
        <StartRoute
          route={route}
          outerRadius={outerRadius}
          outerPadding={outerPadding}
          onBack={() => setPick(null)}
          onGo={(order) => {
            setPick(null);
            stops.startSaved(route.id, { order, go: true });
            onStart?.();
          }}
        />
      ) : (
        <RouteList
          onBuild={onBuild}
          onPick={setPick}
          outerRadius={outerRadius}
          outerPadding={outerPadding}
        />
      )}
    </Swap>
  );
}

/**
 * "Começar rota?": os destinos da rota montada, na ordem da visita. Na multimídia e no
 * celular a fila pode mudar de ordem pela alça (≡), mas não ganha nem perde paradas (Regra 3,
 * ação `reorder` de `can()`). "Ir" abre o "Calculando a melhor rota" e começa a navegação.
 */
function StartRoute({
  route,
  outerRadius,
  outerPadding,
  onBack,
  onGo,
}: {
  route: SavedRoute;
  outerRadius: number;
  outerPadding: number;
  onBack: () => void;
  onGo: (order: string[]) => void;
}) {
  const c = useColors();
  const t = useTint();
  const stops = useStops();
  const phone = usePhone();
  const big = !phone;
  const canReorder = can(
    { role: 'seller', platform: phone ? 'mobile' : 'automotive', channel: 'manual' },
    'route',
    'reorder',
  ).allowed;
  const all = savedRouteIds(route)
    .map((id) => stops.find(id))
    .filter((x): x is MockClient => x !== null);
  const [ids, setIds] = useState(() => all.map((x) => x.id));
  const queue = ids.map((id) => all.find((x) => x.id === id)).filter((x): x is MockClient => !!x);
  const inner = concentric(outerRadius, outerPadding);
  const count = queue.length === 1 ? '1 parada' : `${queue.length} paradas`;
  // Altura comum dos três elementos do topo.
  const ctl = big ? 88 : 76;
  return (
    <>
      {/* Uma linha só, tudo na mesma altura e centralizado (pedido de 01/12/2026): voltar,
          título com a rota e "Ir". Antes eram três linhas desalinhadas. */}
      <View style={[styles.head, { height: ctl }]}>
        <Touchable
          accessibilityRole="button"
          accessibilityLabel="Voltar para as rotas montadas"
          onPress={onBack}
          scaleTo={0.92}
          style={[styles.round, { width: ctl, height: ctl, backgroundColor: c.fill }]}
        >
          <Icon name="chevron-back" size={big ? 40 : 34} color={c.text} />
        </Touchable>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            variant="title2"
            numberOfLines={1}
            style={big ? { fontSize: 38, lineHeight: 46 } : { fontSize: 34, lineHeight: 41 }}
          >
            Começar rota?
          </Text>
          <Text
            variant="callout"
            tone="secondary"
            numberOfLines={1}
            style={big ? { fontSize: 26, lineHeight: 32 } : { fontSize: 25, lineHeight: 31 }}
          >
            {route.name} · {count}
          </Text>
        </View>
        <Touchable
          accessibilityRole="button"
          accessibilityLabel={`Ir: começar ${route.name}`}
          onPress={() => onGo(ids)}
          scaleTo={0.95}
          style={[styles.go, { height: ctl, backgroundColor: c.accent }]}
        >
          <Icon name="navigate" size={big ? 38 : 32} color="#FFFFFF" />
          <Text
            variant="headline"
            color="#FFFFFF"
            style={big ? { fontSize: 32, lineHeight: 38 } : { fontSize: 30, lineHeight: 36 }}
          >
            Ir
          </Text>
        </Touchable>
      </View>
      <View style={{ backgroundColor: t.group, borderRadius: inner, overflow: 'hidden' }}>
        <RouteQueue
          car={big}
          clients={queue}
          radius={inner}
          background={t.group}
          onReorder={canReorder ? setIds : undefined}
          onPick={() => {}}
        />
      </View>
      {canReorder && queue.length > 1 && (
        <View style={styles.note}>
          <Icon name="reorder-three" size={big ? 34 : 30} color={c.textSecondary} />
          <Text
            variant="callout"
            tone="secondary"
            style={[{ flex: 1 }, big && { fontSize: 26, lineHeight: 32 }]}
          >
            Arraste pela alça para mudar a ordem da fila.
          </Text>
        </View>
      )}
    </>
  );
}

function RouteList({
  onBuild,
  onPick,
  outerRadius,
  outerPadding,
}: {
  onBuild?: () => void;
  onPick: (id: string) => void;
  outerRadius: number;
  outerPadding: number;
}) {
  const c = useColors();
  const stops = useStops();
  const phone = usePhone();
  const canBuild = useCanBuildRoutes();
  const big = !phone;
  const name = (id: string) => stops.find(id)?.tradeName ?? '';
  return (
    <>
      {canBuild && onBuild && (
        <OptionGroup outerRadius={outerRadius} outerPadding={outerPadding}>
          <OptionRow
            first
            strong
            big={big}
            icon="add"
            title="Montar nova rota"
            sub="Escolha os clientes; o GoClient ordena"
            onPress={onBuild}
          />
        </OptionGroup>
      )}
      <Text
        variant="title2"
        style={big ? { fontSize: 30, lineHeight: 36 } : { fontSize: 34, lineHeight: 40 }}
      >
        Rotas montadas
      </Text>
      {stops.saved.length === 0 ? (
        <Text variant="body" tone="secondary">
          {canBuild
            ? 'As rotas que você montar aparecem aqui.'
            : 'Monte uma rota no GoClient do celular e ela aparece aqui para começar.'}
        </Text>
      ) : (
        <OptionGroup outerRadius={outerRadius} outerPadding={outerPadding}>
          {stops.saved.map((r, i) => {
            const count = r.ids.length + r.stops.length;
            const first = r.ids[0] ? name(r.ids[0]) : (r.stops[0]?.name ?? '');
            return (
              <OptionRow
                key={r.id}
                first={i === 0}
                big={big}
                icon="trail-sign"
                title={r.name}
                sub={`${count === 1 ? '1 parada' : `${count} paradas`} · ${r.when}${first ? ` · ${first}` : ''}`}
                onPress={() => onPick(r.id)}
              />
            );
          })}
        </OptionGroup>
      )}
      {!canBuild && (
        <View style={styles.note}>
          <Icon name="phone-portrait-outline" size={28} color={c.textSecondary} />
          <Text variant="callout" tone="secondary" style={{ flex: 1 }}>
            Para montar ou mudar uma rota, use o GoClient no celular.
          </Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingRight: spacing[5],
    paddingVertical: spacing[3],
  },
  dot: { alignItems: 'center', justifyContent: 'center' },
  group: { paddingLeft: spacing[5], overflow: 'hidden' },
  note: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  round: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  // Pílula: raio = metade da altura (concêntrica com qualquer cartão em volta).
  go: {
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[6],
  },
});
