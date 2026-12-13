import { useMemo, useState } from 'react';
import { Image, Pressable, Text as RNText, ScrollView, StyleSheet, View } from 'react-native';
import { Icon, type IconName, type Palette, Text, u } from './phone-kit';

/**
 * Painel de figurinhas do campo de mensagem (WhatsApp do iPhone): abas GIF / figurinha com IA /
 * figurinhas, "Criar figurinha" no começo, grade de figurinhas e, embaixo, Recentes, Favoritas
 * e os pacotes, com "Gerenciar".
 *
 * No Preview as figurinhas são de exemplo (emoji em fundo colorido, nossas). No app instalado
 * (WhatsApp Web) vêm as figurinhas de verdade da conta: recentes, favoritas e pacotes
 * (ver `live/store.ts`, comando `stickers`).
 */
export interface StickerItem {
  id: string;
  /** Figurinha de exemplo: o emoji. */
  emoji?: string;
  bg?: string;
  /** Figurinha de verdade: imagem pequena (data URL). */
  uri?: string;
}

export interface StickerGroup {
  id: string;
  title: string;
  items: StickerItem[];
}

const SAMPLE_COLORS = ['#FFD9E0', '#D9ECFF', '#DDF5D6', '#FFF1C9', '#E8DCFF', '#FFE3CC'];
const mk = (pack: string, emojis: string[]): StickerItem[] =>
  emojis.map((e, i) => ({
    id: `${pack}${i}`,
    emoji: e,
    bg: SAMPLE_COLORS[i % SAMPLE_COLORS.length],
  }));

export const SAMPLE_GROUPS: StickerGroup[] = [
  {
    id: 'p1',
    title: 'Carinhas',
    items: mk('a', ['😀', '😂', '🥹', '😍', '😎', '🤔', '😴', '😭', '🥳', '😡', '🙄', '🤯']),
  },
  {
    id: 'p2',
    title: 'Gestos',
    items: mk('b', ['👍', '👏', '🙏', '💪', '✌️', '🤝', '👋', '🫶', '🤞', '👀']),
  },
  {
    id: 'p3',
    title: 'Negócios',
    items: mk('c', ['💰', '📦', '🚚', '✅', '📅', '📞', '🧾', '🛒', '⭐', '🔥']),
  },
];

type PanelView = 'recent' | 'fav' | string;

export function StickerPanel({
  P,
  height,
  bottomInset,
  groups,
  recent,
  favorites,
  loading,
  onPick,
  onFavorite,
  onClose,
}: {
  P: Palette;
  height: number;
  bottomInset: number;
  groups: StickerGroup[];
  recent: StickerItem[];
  favorites: StickerItem[];
  loading?: boolean;
  onPick: (s: StickerItem) => void;
  onFavorite: (s: StickerItem) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'gif' | 'ai' | 'sticker'>('sticker');
  const [view, setView] = useState<PanelView>(recent.length ? 'recent' : (groups[0]?.id ?? 'fav'));
  const items = useMemo(() => {
    if (view === 'recent') return recent;
    if (view === 'fav') return favorites;
    return groups.find((g) => g.id === view)?.items ?? [];
  }, [view, recent, favorites, groups]);
  const line = P.line;
  const tile = P.dark ? '#232424' : '#F2F2F2';
  const cell = u(76);

  const tabBtn = (id: typeof tab, icon: IconName, label: string) => (
    <Pressable
      key={id}
      accessibilityRole="tab"
      accessibilityLabel={label}
      onPress={() => setTab(id)}
      style={[styles.tab, tab === id && { backgroundColor: tile }]}
    >
      {id === 'gif' ? (
        <Text pt={14} weight="semibold" color={tab === id ? P.ink : P.sub}>
          GIF
        </Text>
      ) : (
        <Icon name={icon} pt={22} color={tab === id ? P.ink : P.sub} />
      )}
    </Pressable>
  );

  const bar = (id: PanelView, icon: IconName, label: string) => (
    <Pressable
      key={id}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => setView(id)}
      style={[styles.barBtn, view === id && { backgroundColor: tile }]}
    >
      <Icon name={icon} pt={21} color={view === id ? P.ink : P.sub} />
    </Pressable>
  );

  return (
    <View
      accessibilityLabel="Figurinhas"
      style={[
        styles.root,
        { height, backgroundColor: P.bg, borderTopColor: line, paddingBottom: bottomInset },
      ]}
    >
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar"
          onPress={onClose}
          style={styles.barBtn}
        >
          <Icon name="search" pt={21} color={P.sub} />
        </Pressable>
        <View style={{ flexDirection: 'row', gap: u(6) }}>
          {tabBtn('gif', 'happy-outline', 'GIF')}
          {tabBtn('ai', 'sparkles-outline', 'Figurinha com IA')}
          {tabBtn('sticker', 'albums-outline', 'Figurinhas')}
        </View>
        <View style={styles.barBtn} />
      </View>

      {tab !== 'sticker' ? (
        <View style={styles.empty}>
          <Text pt={15} color={P.sub} style={{ textAlign: 'center' }}>
            {tab === 'gif'
              ? 'GIFs ainda não estão aqui.'
              : 'Figurinhas com IA ainda não estão aqui.'}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Criar figurinha"
            style={[styles.cell, { width: cell, height: cell, backgroundColor: tile }]}
          >
            <Icon name="add" pt={22} color={P.ink} />
            <Text pt={11} color={P.ink} style={{ textAlign: 'center' }}>
              Criar figurinha
            </Text>
          </Pressable>
          {items.map((s) => (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              accessibilityLabel="Figurinha"
              onPress={() => onPick(s)}
              onLongPress={() => onFavorite(s)}
              delayLongPress={350}
              style={[
                styles.cell,
                { width: cell, height: cell, backgroundColor: s.uri ? 'transparent' : s.bg },
              ]}
            >
              {s.uri ? (
                <Image
                  source={{ uri: s.uri }}
                  style={{ width: cell - u(8), height: cell - u(8) }}
                  resizeMode="contain"
                />
              ) : (
                <RNText style={{ fontSize: u(38) }}>{s.emoji}</RNText>
              )}
            </Pressable>
          ))}
          {!items.length && (
            <View style={{ width: '100%', paddingTop: u(20) }}>
              <Text pt={14} color={P.sub} style={{ textAlign: 'center' }}>
                {loading
                  ? 'Carregando as figurinhas do WhatsApp…'
                  : view === 'fav'
                    ? 'Segure uma figurinha para favoritar.'
                    : 'Nada por aqui ainda.'}
              </Text>
            </View>
          )}
        </ScrollView>
      )}

      <View style={[styles.bottom, { borderTopColor: line }]}>
        {bar('recent', 'time-outline', 'Recentes')}
        {bar('fav', 'star-outline', 'Favoritas')}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: u(4), alignItems: 'center' }}
        >
          {groups.map((g) => (
            <Pressable
              key={g.id}
              accessibilityRole="button"
              accessibilityLabel={g.title}
              onPress={() => setView(g.id)}
              style={[styles.barBtn, view === g.id && { backgroundColor: tile }]}
            >
              {g.items[0]?.uri ? (
                <Image
                  source={{ uri: g.items[0].uri }}
                  style={{ width: u(26), height: u(26) }}
                  resizeMode="contain"
                />
              ) : (
                <RNText style={{ fontSize: u(20) }}>{g.items[0]?.emoji ?? '🙂'}</RNText>
              )}
            </Pressable>
          ))}
        </ScrollView>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Gerenciar"
          style={{ paddingHorizontal: u(8) }}
        >
          <Text pt={14} weight="semibold" color={P.green}>
            Gerenciar
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: u(10),
    paddingVertical: u(8),
  },
  tab: {
    minWidth: u(52),
    height: u(34),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: u(10),
  },
  barBtn: {
    width: u(40),
    height: u(36),
    borderRadius: u(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: u(8),
    paddingHorizontal: u(12),
    paddingBottom: u(12),
  },
  cell: { borderRadius: u(14), alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: u(2),
    paddingHorizontal: u(8),
    paddingVertical: u(6),
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
