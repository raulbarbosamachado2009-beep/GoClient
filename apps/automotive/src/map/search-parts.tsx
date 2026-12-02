import { useEffect, useMemo, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { kyteAgentAvailable, kyteLogged } from '../kyte/agent';
import { useKyteList } from '../kyte/store';
import { CLIENTS } from '../mocks/data';
import { spacing, useColors } from '../theme';
import { Presence } from '../ui/motion';
import { Icon, type IconName, Text } from '../ui/primitives';
import { FIXED_LABEL, places, usePlaces } from './places';
import { type FixedSlot, filterQuick, regionTags, type SavedPlace } from './places-model';
import { useTint } from './saved-routes';
import { sharePlace } from './share-host';
import { Tap } from './sheet-context';

/**
 * Peças da busca do Mapa (01/12/2026), iguais no celular e na multimídia (`big`):
 * - Favoritos: Casa, Trabalho e "Rota de hoje" (o resto já está no cartão do destino);
 * - Clientes: lista rápida com as tags de região, sem sair do Mapa;
 * - Recentes: "…" abre Editar, Compartilhar e Apagar ali mesmo, embaixo da linha.
 * Nada abre por cima da tela, então nada fica cortado na borda.
 */

const SIZE = {
  phone: {
    circle: 112,
    icon: 52,
    label: { fontSize: 25, lineHeight: 31 },
    caption: { fontSize: 22, lineHeight: 28 },
    title: { fontSize: 31, lineHeight: 38 },
    sub: { fontSize: 27, lineHeight: 34 },
    dot: 60,
    dotIcon: 32,
    row: 112,
    chip: 68,
    chipText: { fontSize: 27, lineHeight: 34 },
    action: 84,
  },
  car: {
    circle: 112,
    icon: 50,
    label: { fontSize: 26, lineHeight: 32 },
    caption: { fontSize: 22, lineHeight: 28 },
    title: { fontSize: 32, lineHeight: 38 },
    sub: { fontSize: 26, lineHeight: 32 },
    dot: 88,
    dotIcon: 44,
    row: 152,
    chip: 76,
    chipText: { fontSize: 28, lineHeight: 34 },
    action: 96,
  },
};
type Size = (typeof SIZE)['phone'];
const sizeOf = (big: boolean): Size => (big ? SIZE.car : SIZE.phone);

// ─── Favoritos ───────────────────────────────────────────────────────────────────────────

export function Favorites({
  big = false,
  routeSub,
  onRoute,
  onGo,
  onAssign,
  showRoute = true,
}: {
  big?: boolean;
  /** "Rota de hoje" entre os favoritos (no celular ela virou o cartão "Rotas", 02/12/2026). */
  showRoute?: boolean;
  /** Legenda de "Rota de hoje" (nome da última rota montada ou "Montar"). */
  routeSub: string;
  onRoute: () => void;
  /** Ir até Casa/Trabalho já definidos. */
  onGo: (p: SavedPlace) => void;
  /** Definir ou trocar o endereço (abre a busca para escolher). */
  onAssign: (slot: FixedSlot) => void;
}) {
  const S = sizeOf(big);
  const t = useTint();
  const all = usePlaces();
  const fixed = (slot: FixedSlot, icon: IconName) => {
    const p = all[slot];
    return (
      <Circle
        key={slot}
        S={S}
        icon={icon}
        label={FIXED_LABEL[slot]}
        sub={p ? shortAddress(p.address) : 'Adicionar'}
        subAccent={!p}
        filled={!!p}
        tint={t}
        onPress={() => (p ? onGo(p) : onAssign(slot))}
        onLongPress={() => onAssign(slot)}
        hint={p ? 'Segure para trocar o endereço' : undefined}
      />
    );
  };
  return (
    <View style={styles.favorites}>
      {fixed('home', 'home')}
      {fixed('school', 'school')}
      {fixed('work', 'briefcase')}
      {/* Sem "Rota de hoje", a terceira coluna fica vazia: Casa e Trabalho não se espalham. */}
      {!showRoute && <View style={styles.circleWrap} />}
      {showRoute && (
        <Circle
          S={S}
          icon="play"
          label="Rota de hoje"
          sub={routeSub}
          subAccent
          filled
          tint={t}
          onPress={onRoute}
        />
      )}
    </View>
  );
}

function Circle({
  S,
  icon,
  label,
  sub,
  subAccent,
  filled,
  tint,
  onPress,
  onLongPress,
  hint,
}: {
  S: Size;
  icon: IconName;
  label: string;
  sub: string;
  subAccent?: boolean;
  filled: boolean;
  tint: ReturnType<typeof useTint>;
  onPress: () => void;
  onLongPress?: () => void;
  hint?: string;
}) {
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${sub}`}
      accessibilityHint={hint}
      onPress={onPress}
      onLongPress={onLongPress}
      scaleTo={0.94}
      style={styles.circleWrap}
    >
      <View
        style={[
          styles.circle,
          {
            width: S.circle,
            height: S.circle,
            borderRadius: S.circle / 2,
            backgroundColor: filled ? tint.ink : tint.soft,
          },
        ]}
      >
        <Icon name={icon} size={S.icon} color={filled ? '#FFFFFF' : tint.ink} />
      </View>
      <Text variant="headline" style={S.label} numberOfLines={1}>
        {label}
      </Text>
      <Text
        variant="callout"
        tone={subAccent ? 'accent' : 'secondary'}
        style={S.caption}
        numberOfLines={1}
      >
        {sub}
      </Text>
    </Tap>
  );
}

/** "Rua Coronel Quirino, 1500 · Cambuí, Campinas" → "Rua Coronel Quirino, 1500". */
const shortAddress = (a: string) => a.split(' · ')[0]?.split(' - ')[0] ?? a;

// ─── Clientes: lista rápida com tags de região ───────────────────────────────────────────

export interface QuickClient {
  key: string;
  title: string;
  sub: string;
  tag?: string;
  /** Cliente de exemplo (Preview) ou nome do cliente no Kyte (app). */
  pick: { mock: string } | { kyte: string };
}

/** Clientes para a lista rápida: os do Kyte no app (tag = bairro), os de exemplo no Preview. */
export function useQuickClients(active: boolean): { rows: QuickClient[]; loading: boolean } {
  const kyteOn = active && kyteAgentAvailable() && kyteLogged();
  const kyte = useKyteList('customer', kyteOn);
  return useMemo(() => {
    if (kyteOn) {
      const list = kyte.list ?? [];
      return {
        loading: !kyte.list,
        rows: list.map((c) => ({
          key: c.id || c.name,
          title: c.name,
          sub: [c.address, c.city].filter(Boolean).join(' · ') || 'Sem endereço no Kyte',
          tag: c.district || c.city || undefined,
          pick: { kyte: c.name },
        })),
      };
    }
    return {
      loading: false,
      rows: CLIENTS.map((x) => ({
        key: x.id,
        title: x.tradeName,
        sub: `${x.address} · ${x.district.split(' · ')[0]}`,
        tag: x.region === 'Todas' ? undefined : x.region,
        pick: { mock: x.id },
      })),
    };
  }, [kyteOn, kyte.list]);
}

export function QuickClients({
  big = false,
  query = '',
  limit,
  notice,
  onPick,
  onMore,
  title = 'Clientes',
  groupStyle,
}: {
  big?: boolean;
  /** Texto do campo de busca (filtra a lista). */
  query?: string;
  /** Quantos mostrar antes do "Ver todos" (sem limite = todos). */
  limit?: number;
  notice?: string | null;
  onPick: (c: QuickClient) => void;
  onMore?: () => void;
  title?: string | null;
  /** Fundo/raio do grupo (o do celular e o da multimídia são diferentes). */
  groupStyle: object;
}) {
  const S = sizeOf(big);
  const c = useColors();
  const t = useTint();
  const { rows, loading } = useQuickClients(true);
  const [tag, setTag] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const tags = useMemo(() => regionTags(rows.map((r) => r.tag)), [rows]);
  const shown = filterQuick(rows, tag, query);
  const cut = limit && !showAll && !query && !tag ? shown.slice(0, limit) : shown;
  const more = cut.length < shown.length;

  return (
    <View style={{ gap: spacing[4] }}>
      {title !== null && (
        <View style={styles.sectionRow}>
          <Text variant="title2" style={big ? styles.sectionCar : styles.sectionPhone}>
            {title}
          </Text>
          {more && (
            <Tap
              accessibilityRole="button"
              onPress={() => (onMore ? onMore() : setShowAll(true))}
              style={styles.more}
            >
              <Text variant="headline" tone="accent" style={S.sub}>
                Ver todos
              </Text>
            </Tap>
          )}
        </View>
      )}
      {tags.length > 0 && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.chips}
          style={{ flexGrow: 0 }}
        >
          {tags.map((r) => {
            const on = tag === r;
            return (
              <Tap
                key={r}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setTag(on ? null : r)}
                scaleTo={0.95}
                style={[
                  styles.chip,
                  { height: S.chip, borderRadius: S.chip / 2 },
                  { backgroundColor: on ? t.ink : t.soft },
                ]}
              >
                <Icon name="location" size={26} color={on ? '#FFFFFF' : t.ink} />
                <Text variant="headline" style={S.chipText} color={on ? '#FFFFFF' : c.text}>
                  {r}
                </Text>
              </Tap>
            );
          })}
        </ScrollView>
      )}
      {notice ? (
        <Text variant="callout" tone="secondary" style={S.sub}>
          {notice}
        </Text>
      ) : null}
      <View style={[styles.group, groupStyle]}>
        {cut.length === 0 ? (
          <View style={styles.empty}>
            <Text variant="callout" tone="secondary" style={S.sub}>
              {loading
                ? 'Carregando os clientes do Kyte…'
                : tag
                  ? `Nenhum cliente em ${tag}.`
                  : 'Nenhum cliente encontrado.'}
            </Text>
          </View>
        ) : (
          cut.map((x, i) => (
            <Row
              key={x.key}
              S={S}
              first={i === 0}
              icon="storefront"
              dot={t.ink}
              title={x.title}
              sub={x.tag ? `${x.tag} · ${x.sub}` : x.sub}
              onPress={() => {
                Keyboard.dismiss();
                onPick(x);
              }}
            />
          ))
        )}
      </View>
    </View>
  );
}

// ─── Recentes com "…" (Editar, Compartilhar, Apagar) ─────────────────────────────────────

export function RecentPlaces({
  big = false,
  onGo,
  groupStyle,
  title = 'Recentes',
}: {
  big?: boolean;
  onGo: (p: SavedPlace) => void;
  groupStyle: object;
  title?: string;
}) {
  const S = sizeOf(big);
  const c = useColors();
  const { recent } = usePlaces();
  // Linha com as ações abertas e linha em edição (uma de cada vez).
  const [openId, setOpenId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  if (!recent.length) return null;
  return (
    <View style={{ gap: spacing[4] }}>
      <Text variant="title2" style={big ? styles.sectionCar : styles.sectionPhone}>
        {title}
      </Text>
      <View style={[styles.group, groupStyle]}>
        {recent.map((x, i) => (
          <View key={x.id}>
            {editId === x.id ? (
              <EditRow
                S={S}
                place={x}
                first={i === 0}
                onDone={() => {
                  setEditId(null);
                  setOpenId(null);
                }}
              />
            ) : (
              <Row
                S={S}
                first={i === 0}
                icon={x.kind === 'client' ? 'storefront' : 'location-sharp'}
                dot={x.kind === 'client' ? c.accent : '#FF375F'}
                title={x.title}
                sub={x.address}
                onPress={() => {
                  setOpenId(null);
                  onGo(x);
                }}
                trailing={
                  <Tap
                    accessibilityRole="button"
                    accessibilityLabel={`Opções de ${x.title}`}
                    accessibilityState={{ expanded: openId === x.id }}
                    onPress={() => setOpenId(openId === x.id ? null : x.id)}
                    hitSlop={12}
                    style={[
                      styles.moreBtn,
                      {
                        width: S.dot,
                        height: S.dot,
                        borderRadius: S.dot / 2,
                        backgroundColor: openId === x.id ? c.fillStrong : 'transparent',
                      },
                    ]}
                  >
                    <Icon name="ellipsis-horizontal" size={big ? 40 : 36} color={c.textSecondary} />
                  </Tap>
                }
              />
            )}
            <Presence show={openId === x.id && editId !== x.id} distance={-8}>
              {openId === x.id && editId !== x.id ? (
                <View style={[styles.actions, { paddingLeft: spacing[5] }]}>
                  <Action S={S} icon="pencil" label="Editar" onPress={() => setEditId(x.id)} />
                  <Action
                    S={S}
                    icon="share-outline"
                    label="Compartilhar"
                    onPress={() => {
                      setOpenId(null);
                      sharePlace(x);
                    }}
                  />
                  <Action
                    S={S}
                    icon="trash"
                    label="Apagar"
                    danger
                    onPress={() => {
                      setOpenId(null);
                      places.remove(x.id);
                    }}
                  />
                </View>
              ) : null}
            </Presence>
          </View>
        ))}
      </View>
    </View>
  );
}

function Action({
  S,
  icon,
  label,
  danger,
  onPress,
}: {
  S: Size;
  icon: IconName;
  label: string;
  danger?: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  const ink = danger ? c.danger : c.accent;
  return (
    <Tap
      accessibilityRole="button"
      onPress={onPress}
      scaleTo={0.95}
      style={[
        styles.action,
        styles.actionFlex,
        // Largura de cada botão proporcional ao texto: "Compartilhar" não fica cortado.
        { flex: label.length + 5 },
        { height: S.action, borderRadius: S.action / 2, backgroundColor: c.fillStrong },
      ]}
    >
      <Icon name={icon} size={28} color={ink} />
      <Text variant="headline" style={S.chipText} color={ink} numberOfLines={1}>
        {label}
      </Text>
    </Tap>
  );
}

function EditRow({
  S,
  place,
  first,
  onDone,
}: {
  S: Size;
  place: SavedPlace;
  first: boolean;
  onDone: () => void;
}) {
  const c = useColors();
  const [title, setTitle] = useState(place.title);
  const [address, setAddress] = useState(place.address);
  useEffect(() => {
    setTitle(place.title);
    setAddress(place.address);
  }, [place.title, place.address]);
  const field = [S.title, styles.field, { color: c.text, backgroundColor: c.fillStrong }];
  return (
    <View
      style={[
        styles.edit,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.separator },
      ]}
    >
      <Text variant="callout" tone="secondary" style={S.caption}>
        Nome
      </Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        autoFocus
        returnKeyType="next"
        accessibilityLabel="Nome do local"
        selectionColor={c.accent}
        style={field}
      />
      <Text variant="callout" tone="secondary" style={S.caption}>
        Endereço
      </Text>
      <TextInput
        value={address}
        onChangeText={setAddress}
        returnKeyType="done"
        accessibilityLabel="Endereço do local"
        selectionColor={c.accent}
        style={field}
        onSubmitEditing={() => {
          places.edit(place.id, { title, address });
          onDone();
        }}
      />
      <View style={styles.editButtons}>
        <Tap
          accessibilityRole="button"
          onPress={() => {
            Keyboard.dismiss();
            onDone();
          }}
          style={[styles.action, { height: S.action, borderRadius: S.action / 2, flex: 1 }]}
        >
          <Text variant="headline" tone="accent" style={S.chipText}>
            Cancelar
          </Text>
        </Tap>
        <Tap
          accessibilityRole="button"
          onPress={() => {
            Keyboard.dismiss();
            places.edit(place.id, { title, address });
            onDone();
          }}
          style={[
            styles.action,
            { height: S.action, borderRadius: S.action / 2, flex: 1, backgroundColor: c.accent },
          ]}
        >
          <Text variant="headline" style={S.chipText} color="#FFFFFF">
            Salvar
          </Text>
        </Tap>
      </View>
    </View>
  );
}

// ─── Linha comum ─────────────────────────────────────────────────────────────────────────

export function Row({
  S,
  first,
  icon,
  dot,
  title,
  sub,
  onPress,
  trailing,
}: {
  S: Size;
  first: boolean;
  icon: IconName;
  dot: string;
  title: string;
  sub: string;
  onPress: () => void;
  trailing?: React.ReactNode;
}) {
  const c = useColors();
  return (
    <View
      style={[
        styles.row,
        { minHeight: S.row },
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.separator },
      ]}
    >
      <Tap
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onPress}
        scaleTo={0.98}
        style={styles.rowMain}
      >
        <View
          style={[
            styles.dot,
            { width: S.dot, height: S.dot, borderRadius: S.dot / 2, backgroundColor: dot },
          ]}
        >
          <Icon name={icon} size={S.dotIcon} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="headline" style={S.title} numberOfLines={1}>
            {title}
          </Text>
          <Text variant="callout" tone="secondary" style={S.sub} numberOfLines={1}>
            {sub}
          </Text>
        </View>
      </Tap>
      {trailing}
    </View>
  );
}

export { sizeOf };

const styles = StyleSheet.create({
  favorites: { flexDirection: 'row', gap: spacing[3] },
  circleWrap: { flex: 1, alignItems: 'center', gap: 2, minWidth: 0 },
  circle: { alignItems: 'center', justifyContent: 'center', marginBottom: spacing[2] },
  sectionRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  sectionPhone: { fontSize: 38, lineHeight: 46, marginTop: spacing[3] },
  sectionCar: { fontSize: 30, lineHeight: 36, marginTop: spacing[2] },
  more: { paddingBottom: 4 },
  chips: { gap: spacing[3] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[5],
  },
  group: { overflow: 'hidden' },
  empty: { alignItems: 'center', paddingVertical: spacing[8], paddingHorizontal: spacing[5] },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing[4] },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[5],
    paddingVertical: spacing[4],
    paddingLeft: spacing[5],
  },
  dot: { alignItems: 'center', justifyContent: 'center' },
  moreBtn: { alignItems: 'center', justifyContent: 'center' },
  actions: {
    flexDirection: 'row',
    gap: spacing[2],
    paddingRight: spacing[4],
    paddingBottom: spacing[4],
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[5],
  },
  actionFlex: { flex: 1, minWidth: 0, paddingHorizontal: spacing[2] },
  edit: { padding: spacing[5], gap: spacing[2] },
  field: {
    borderRadius: 18,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    marginBottom: spacing[2],
  },
  editButtons: { flexDirection: 'row', gap: spacing[3], marginTop: spacing[2] },
});
