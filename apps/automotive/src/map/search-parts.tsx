import { useEffect, useMemo, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { kyteAgentAvailable, kyteLogged } from '../kyte/agent';
import { useKyteList } from '../kyte/store';
import { CLIENTS } from '../mocks/data';
import { spacing, useColors } from '../theme';
import { Presence } from '../ui/motion';
import { Icon, type IconName, Text } from '../ui/primitives';
import {
  PLACE_CATEGORIES,
  type PlaceCategoryId,
  type PlaceResult,
  useNearbyPlaces,
} from './place-search';
import { FIXED_LABEL, places, usePlaces } from './places';
import {
  type AssignSlot,
  type FixedSlot,
  filterQuick,
  regionTags,
  type SavedPlace,
} from './places-model';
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
  title,
  routeSub,
  onRoute,
  onGo,
  onAssign,
  onCreate,
  showRoute = true,
}: {
  big?: boolean;
  /** Título da seção; o botão "Editar" fica do lado dele. */
  title?: string;
  /** "Rota de hoje" entre os favoritos (no celular ela virou o cartão "Rotas", 02/12/2026). */
  showRoute?: boolean;
  /** Legenda de "Rota de hoje" (nome da última rota montada ou "Montar"). */
  routeSub: string;
  onRoute: () => void;
  /** Ir até um favorito (Casa, Escola, Trabalho ou um criado). */
  onGo: (p: SavedPlace) => void;
  /** Definir ou trocar o endereço de um favorito fixo (abre a busca para escolher). */
  onAssign: (slot: AssignSlot) => void;
  /** "+ Criar": abre a busca para escolher o lugar do novo favorito. */
  onCreate: () => void;
}) {
  const S = sizeOf(big);
  const t = useTint();
  const c = useColors();
  const all = usePlaces();
  const custom = all.favorites ?? [];
  // Modo Editar (botão ao lado do título ou segurar um favorito): cada favorito ganha um "−"
  // para apagar e tocar nele abre a edição. Uma confirmação antes de apagar.
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const filled = !!(all.home || all.school || all.work || custom.length);
  const done = () => {
    setEditing(false);
    setForm(null);
    setConfirm(null);
  };

  type Item = {
    key: string;
    icon: IconName;
    label: string;
    sub: string;
    subAccent?: boolean;
    filled: boolean;
    place: SavedPlace | null;
    fixed?: FixedSlot;
  };
  const fixedItem = (slot: FixedSlot, icon: IconName): Item => {
    const p = all[slot] ?? null;
    return {
      key: slot,
      icon,
      label: FIXED_LABEL[slot],
      sub: p ? shortAddress(p.address) : 'Adicionar',
      subAccent: !p,
      filled: !!p,
      place: p,
      fixed: slot,
    };
  };
  const items: Item[] = [
    fixedItem('home', 'home'),
    fixedItem('school', 'school'),
    fixedItem('work', 'briefcase'),
    ...(showRoute
      ? [
          {
            key: 'route',
            icon: 'play' as IconName,
            label: 'Rota de hoje',
            sub: routeSub,
            subAccent: true,
            filled: true,
            place: null,
          },
        ]
      : []),
    ...custom.map(
      (p): Item => ({
        key: p.id,
        icon: 'bookmark',
        label: p.title,
        sub: shortAddress(p.address),
        filled: true,
        place: p,
      }),
    ),
  ];
  const rows: (Item | null)[][] = [];
  const all4 = [...items, ...(editing ? [] : [null])]; // null = o botão "+ Criar"
  for (let i = 0; i < all4.length; i += 4) {
    const row: (Item | null)[] = all4.slice(i, i + 4);
    rows.push(row);
  }
  const open = (it: Item) => {
    if (it.key === 'route') return onRoute();
    if (editing) {
      if (it.place) setForm(it.key);
      else if (it.fixed) onAssign(it.fixed);
      return;
    }
    if (it.place) onGo(it.place);
    else if (it.fixed) onAssign(it.fixed);
  };
  const editingItem = items.find((i) => i.key === form && i.place) ?? null;
  const confirmItem = items.find((i) => i.key === confirm) ?? null;
  const askDelete = (it: Item) => setConfirm(it.key);
  const doDelete = (it: Item) => {
    if (it.fixed) places.setFixed(it.fixed, null);
    else if (it.place) places.removeFavorite(it.place.id);
    setConfirm(null);
  };

  return (
    <View style={{ gap: spacing[4] }}>
      {title !== undefined && (
        <View style={styles.sectionRow}>
          <Text variant="title2" style={big ? styles.sectionCar : styles.sectionPhone}>
            {title}
          </Text>
          {(filled || editing) && (
            <Tap
              accessibilityRole="button"
              accessibilityLabel={editing ? 'Concluir a edição dos favoritos' : 'Editar favoritos'}
              onPress={() => (editing ? done() : setEditing(true))}
              style={styles.more}
            >
              <Text variant="headline" tone="accent" style={S.sub}>
                {editing ? 'Concluir' : 'Editar'}
              </Text>
            </Tap>
          )}
        </View>
      )}
      {rows.map((row, ri) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: linhas fixas de 4 colunas
        <View key={ri} style={styles.favorites}>
          {row.map((it) =>
            it ? (
              <Circle
                key={it.key}
                S={S}
                icon={it.icon}
                label={it.label}
                sub={it.sub}
                subAccent={it.subAccent}
                filled={it.filled}
                tint={t}
                onPress={() => open(it)}
                onLongPress={it.key === 'route' ? undefined : () => setEditing(true)}
                hint={it.key === 'route' ? undefined : 'Segure para editar ou apagar'}
                editBadge={
                  editing && it.filled && it.key !== 'route' ? (
                    <Tap
                      accessibilityRole="button"
                      accessibilityLabel={`Editar ${it.label}`}
                      onPress={() => setForm(it.key)}
                      hitSlop={10}
                      style={[styles.minus, { backgroundColor: c.accent }]}
                    >
                      <Icon name="pencil" size={big ? 28 : 24} color="#FFFFFF" />
                    </Tap>
                  ) : undefined
                }
                badge={
                  editing && it.filled && it.key !== 'route' ? (
                    <Tap
                      accessibilityRole="button"
                      accessibilityLabel={`Apagar ${it.label}`}
                      onPress={() => askDelete(it)}
                      hitSlop={10}
                      style={[styles.minus, { backgroundColor: c.danger }]}
                    >
                      <Icon name="remove" size={big ? 34 : 30} color="#FFFFFF" />
                    </Tap>
                  ) : undefined
                }
              />
            ) : (
              <Circle
                key="create"
                S={S}
                icon="add"
                label="Criar"
                sub="Novo favorito"
                subAccent
                filled={false}
                tint={t}
                onPress={onCreate}
              />
            ),
          )}
          {/* Completa a linha para os círculos não se espalharem. */}
          {row.length < 4 &&
            Array.from({ length: 4 - row.length }, (_, k) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: espaços vazios iguais
              <View key={`gap${k}`} style={styles.circleWrap} />
            ))}
        </View>
      ))}
      {confirmItem && (
        <View style={[styles.confirm, { backgroundColor: t.soft }]}>
          <Text variant="headline" style={[S.sub, { flex: 1 }]} numberOfLines={2}>
            Apagar “{confirmItem.label}” dos favoritos?
          </Text>
          <Tap
            accessibilityRole="button"
            onPress={() => setConfirm(null)}
            style={[styles.action, { height: S.action, borderRadius: S.action / 2 }]}
          >
            <Text variant="headline" tone="accent" style={S.chipText}>
              Cancelar
            </Text>
          </Tap>
          <Tap
            accessibilityRole="button"
            onPress={() => doDelete(confirmItem)}
            style={[
              styles.action,
              { height: S.action, borderRadius: S.action / 2, backgroundColor: c.danger },
            ]}
          >
            <Text variant="headline" style={S.chipText} color="#FFFFFF">
              Apagar
            </Text>
          </Tap>
        </View>
      )}
      {editingItem?.place && (
        <View style={[styles.editCard, { backgroundColor: t.soft }]}>
          <EditRow
            S={S}
            place={editingItem.place}
            first
            lockTitle={!!editingItem.fixed}
            onSave={(patch) => {
              const fixed = editingItem.fixed;
              if (fixed && editingItem.place)
                places.setFixed(fixed, {
                  address: patch.address.trim() || editingItem.place.address,
                  phone: editingItem.place.phone,
                  ref: undefined,
                });
              else if (editingItem.place) places.editFavorite(editingItem.place.id, patch);
            }}
            onSearch={
              editingItem.fixed
                ? () => {
                    const slot = editingItem.fixed as FixedSlot;
                    done();
                    onAssign(slot);
                  }
                : undefined
            }
            onDone={() => setForm(null)}
          />
        </View>
      )}
    </View>
  );
}

/**
 * Passo final de "+ Criar": o lugar já foi escolhido na busca; falta dar um nome (pedido de
 * 08/12/2026). Salvar põe o favorito ao lado de Casa, Escola e Trabalho.
 */
export function NewFavorite({
  big = false,
  address,
  onSave,
  onCancel,
}: {
  big?: boolean;
  address: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}) {
  const S = sizeOf(big);
  const c = useColors();
  const t = useTint();
  const [name, setName] = useState('');
  const ok = name.trim().length > 0;
  const save = () => {
    if (!ok) return;
    Keyboard.dismiss();
    onSave(name.trim());
  };
  return (
    <View style={{ gap: spacing[4] }}>
      <Text variant="title2" style={big ? styles.sectionCar : styles.sectionPhone}>
        Novo favorito
      </Text>
      <View style={[styles.editCard, { backgroundColor: t.soft, padding: spacing[5], gap: 4 }]}>
        <Text variant="callout" tone="secondary" style={S.caption}>
          Lugar
        </Text>
        <Text variant="headline" style={S.title} numberOfLines={3}>
          {address}
        </Text>
        <Text variant="callout" tone="secondary" style={[S.caption, { marginTop: spacing[3] }]}>
          Nome
        </Text>
        <TextInput
          value={name}
          onChangeText={setName}
          autoFocus
          maxLength={24}
          returnKeyType="done"
          onSubmitEditing={save}
          placeholder="Ex.: Academia, Mãe, Depósito"
          placeholderTextColor={c.textTertiary}
          accessibilityLabel="Nome do favorito"
          selectionColor={c.accent}
          style={[S.title, styles.field, { color: c.text, backgroundColor: c.fillStrong }]}
        />
        <View style={styles.editButtons}>
          <Tap
            accessibilityRole="button"
            onPress={() => {
              Keyboard.dismiss();
              onCancel();
            }}
            style={[styles.action, { height: S.action, borderRadius: S.action / 2, flex: 1 }]}
          >
            <Text variant="headline" tone="accent" style={S.chipText}>
              Cancelar
            </Text>
          </Tap>
          <Tap
            accessibilityRole="button"
            accessibilityState={{ disabled: !ok }}
            onPress={save}
            style={[
              styles.action,
              {
                height: S.action,
                borderRadius: S.action / 2,
                flex: 1,
                backgroundColor: c.accent,
                opacity: ok ? 1 : 0.4,
              },
            ]}
          >
            <Text variant="headline" style={S.chipText} color="#FFFFFF">
              Salvar
            </Text>
          </Tap>
        </View>
      </View>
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
  badge,
  editBadge,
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
  /** "−" de apagar, no canto do círculo (modo Editar). */
  badge?: React.ReactNode;
  /** Lápis de editar, no canto oposto (modo Editar). */
  editBadge?: React.ReactNode;
}) {
  return (
    <View style={styles.circleWrap}>
      <Tap
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${sub}`}
        accessibilityHint={hint}
        onPress={onPress}
        onLongPress={onLongPress}
        scaleTo={0.94}
        style={styles.circleTap}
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
      {badge ? (
        <View style={[styles.badgeSlot, { right: '50%', marginRight: -S.circle / 2 - 6 }]}>
          {badge}
        </View>
      ) : null}
      {editBadge ? (
        <View style={[styles.badgeSlot, { left: '50%', marginLeft: -S.circle / 2 - 6 }]}>
          {editBadge}
        </View>
      ) : null}
    </View>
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

// ─── Lugares: favoritos, recentes e o que há perto ──────────────────────────────────────

/**
 * Tela "Lugares" (pedido de 13/12/2026): os favoritos com endereço, os recentes e, por
 * categoria (combustível, restaurantes...), o que há perto do carro. Tocar leva até o lugar.
 */
export function PlacesBrowser({
  big = false,
  onGo,
  onPickPlace,
  groupStyle,
}: {
  big?: boolean;
  onGo: (p: SavedPlace) => void;
  onPickPlace: (p: PlaceResult) => void;
  groupStyle: object;
}) {
  const S = sizeOf(big);
  const c = useColors();
  const t = useTint();
  const saved = usePlaces();
  const [cat, setCat] = useState<PlaceCategoryId>('fuel');
  const near = useNearbyPlaces(cat);
  const favs = [
    ...(saved.home ? [{ p: saved.home, icon: 'home' as const }] : []),
    ...(saved.school ? [{ p: saved.school, icon: 'school' as const }] : []),
    ...(saved.work ? [{ p: saved.work, icon: 'briefcase' as const }] : []),
    ...(saved.favorites ?? []).map((p) => ({ p, icon: 'star' as const })),
  ];
  const title = big ? styles.sectionCar : styles.sectionPhone;
  return (
    <View style={{ gap: spacing[5] }}>
      {favs.length > 0 && (
        <View style={{ gap: spacing[4] }}>
          <Text variant="title2" style={title}>
            Favoritos
          </Text>
          <View style={[styles.group, groupStyle]}>
            {favs.map(({ p, icon }, i) => (
              <Row
                key={p.id}
                S={S}
                first={i === 0}
                icon={icon}
                dot={t.ink}
                title={p.title}
                sub={p.address}
                onPress={() => onGo(p)}
              />
            ))}
          </View>
        </View>
      )}
      <RecentPlaces big={big} onGo={onGo} groupStyle={groupStyle} />
      <View style={{ gap: spacing[4] }}>
        <Text variant="title2" style={title}>
          Próximos
        </Text>
        <ScrollView
          showsVerticalScrollIndicator={false}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.chips}
          style={{ flexGrow: 0 }}
        >
          {PLACE_CATEGORIES.map((x) => {
            const on = cat === x.id;
            return (
              <Tap
                key={x.id}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setCat(x.id)}
                scaleTo={0.95}
                style={[
                  styles.chip,
                  { height: S.chip, borderRadius: S.chip / 2 },
                  { backgroundColor: on ? t.ink : t.soft },
                ]}
              >
                <Icon name={x.icon} size={26} color={on ? '#FFFFFF' : t.ink} />
                <Text variant="headline" style={S.chipText} color={on ? '#FFFFFF' : c.text}>
                  {x.label}
                </Text>
              </Tap>
            );
          })}
        </ScrollView>
        <View style={[styles.group, groupStyle]}>
          {near.places.length === 0 ? (
            <View style={styles.empty}>
              <Text variant="callout" tone="secondary" style={S.sub}>
                {near.loading ? 'Procurando lugares perto…' : 'Nenhum lugar encontrado perto.'}
              </Text>
            </View>
          ) : (
            near.places.map((x, i) => (
              <Row
                key={x.label}
                S={S}
                first={i === 0}
                icon="location-sharp"
                dot="#FF375F"
                title={x.title}
                sub={[x.distance, x.sub].filter(Boolean).join(' · ')}
                onPress={() => onPickPlace(x)}
              />
            ))
          )}
        </View>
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
  onSave = (patch) => places.edit(place.id, patch),
  lockTitle = false,
  onSearch,
}: {
  S: Size;
  place: SavedPlace;
  first: boolean;
  onDone: () => void;
  /** Quem grava (por padrão, um recente; os favoritos criados passam o deles). */
  onSave?: (patch: { title: string; address: string }) => void;
  /** Casa, Escola e Trabalho têm nome fixo: só o endereço muda. */
  lockTitle?: boolean;
  /** "Escolher na busca": troca o endereço pela busca (favoritos fixos). */
  onSearch?: () => void;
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
      {lockTitle ? (
        <Text variant="headline" style={S.title}>
          {title}
        </Text>
      ) : (
        <>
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
        </>
      )}
      <Text variant="callout" tone="secondary" style={S.caption}>
        Endereço
      </Text>
      <TextInput
        value={address}
        onChangeText={setAddress}
        autoFocus={lockTitle}
        returnKeyType="done"
        accessibilityLabel="Endereço do local"
        selectionColor={c.accent}
        style={field}
        onSubmitEditing={() => {
          onSave({ title, address });
          onDone();
        }}
      />
      {onSearch && (
        <Tap accessibilityRole="button" onPress={onSearch} style={{ paddingVertical: spacing[2] }}>
          <Text variant="headline" tone="accent" style={S.sub}>
            Escolher na busca
          </Text>
        </Tap>
      )}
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
            onSave({ title, address });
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
  circleWrap: { flex: 1, alignItems: 'center', minWidth: 0 },
  circleTap: { alignItems: 'center', gap: 2, alignSelf: 'stretch' },
  badgeSlot: { position: 'absolute', top: -8 },
  minus: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[4],
    borderRadius: 28,
  },
  editCard: { borderRadius: 28, overflow: 'hidden' },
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
