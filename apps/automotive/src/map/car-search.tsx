import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { kyteAgent } from '../kyte/agent';
import { customerAddress, findCustomer } from '../kyte/store';
import { CLIENTS, type MockClient } from '../mocks/data';
import { concentric, layout, spacing, type, useColors } from '../theme';
import { appleEase, Swap, useMotionBlur } from '../ui/motion';
import { Blur, Icon, Text, Touchable } from '../ui/primitives';
import { useMapNav } from './map-nav';
import { useKyteNames } from './phone-sheet';
import { usePlaceSearch } from './place-search';
import { FIXED_LABEL, fromClient, noteRecent, places, slotLabel, usePlaces } from './places';
import { type AssignSlot, type FixedSlot, isFixedId, type SavedPlace } from './places-model';
import { OptionGroup, OptionRow, SavedRoutes, useTint } from './saved-routes';
import {
  Favorites,
  NewFavorite,
  type QuickClient,
  QuickClients,
  RecentPlaces,
} from './search-parts';
import { shareMyLocation } from './share-host';
import { SheetLock } from './sheet-context';
import { type ExternalStop, useStops } from './stops';

/** Fechada: pílula de busca. Aberta: cartão grande com as opções da aba do celular. */
const CLOSED = { w: 520, h: 84, r: 42 };
const OPEN = { w: 620, r: 52 };
const PAD = 24;
/** Raio de dentro (borda concêntrica): 52 − 24 = 28. */
const INNER = concentric(OPEN.r, PAD);
const DURATION = 520;

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Busca do Mapa na multimídia, no estilo da Apple. Tocar na pílula faz a forma dela crescer
 * suavemente até virar um cartão grande (largura, altura e cantos animados juntos) com as
 * mesmas opções da aba puxável do celular: atalhos, recentes e as rotas montadas. Os
 * elementos entram e saem com fade, e um desfoque de movimento passa pelo cartão enquanto
 * ele muda de forma (abrindo e fechando).
 */
export function CarSearch({ maxHeight }: { maxHeight: number }) {
  const c = useColors();
  const t = useTint();
  const mapNav = useMapNav();
  const stops = useStops();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const p = useRef(new Animated.Value(0)).current;
  const [open, setOpen] = useState(false);
  // Conteúdo do cartão: início (atalhos e recentes) ou a lista de rotas montadas.
  const [view, setView] = useState<'home' | 'routes'>('home');
  const [query, setQuery] = useState('');
  // Rota já escolhida ao abrir "Rotas" (atalho "Começar" da última rota montada).
  const [pick, setPick] = useState<string | undefined>();
  // Arrastando uma parada em "Começar rota?": a lista não rola.
  const [dragging, setDragging] = useState(false);
  // "Começar rota?" aberto: o "Voltar" da busca some (a tela tem o próprio).
  const [picked, setPicked] = useState(false);
  // Casa/Trabalho sendo definido: escolher um cliente ou lugar grava o endereço.
  const [assign, setAssign] = useState<AssignSlot | null>(null);
  const [draft, setDraft] = useState<{ address: string; phone?: string; ref?: string } | null>(
    null,
  );
  const fixedNow = usePlaces();

  const animate = (to: 0 | 1, done?: () => void) =>
    Animated.timing(p, {
      toValue: to,
      duration: DURATION,
      easing: appleEase,
      // Largura, altura e cantos não andam no driver nativo.
      useNativeDriver: false,
    }).start(done);

  const show = () => {
    if (open) return;
    setOpen(true);
    animate(1, () => input.current?.focus());
  };
  const hide = () => {
    Keyboard.dismiss();
    input.current?.blur();
    animate(0, () => {
      setOpen(false);
      setView('home');
      setPick(undefined);
      setQuery('');
      setNotice(null);
      setAssign(null);
    });
  };
  useEffect(() => () => p.stopAnimation(), [p]);

  const go = (id: string) => {
    const x = CLIENTS.find((k) => k.id === id);
    if (x) noteRecent(fromClient(x));
    hide();
    mapNav({ rota: 'cliente', id });
  };
  const saveFixed = (slot: AssignSlot, at: { address: string; phone?: string; ref?: string }) => {
    if (slot === 'new') {
      setDraft(at);
      setAssign(null);
      setQuery('');
      setNotice(null);
      Keyboard.dismiss();
      return;
    }
    places.setFixed(slot, at);
    setAssign(null);
    setQuery('');
    setNotice(null);
    Keyboard.dismiss();
  };
  const goSaved = (sp: SavedPlace) => {
    if (assign) return saveFixed(assign, { address: sp.address, phone: sp.phone, ref: sp.ref });
    if (sp.ref && CLIENTS.some((k) => k.id === sp.ref)) {
      noteRecent(sp);
      hide();
      mapNav({ rota: 'cliente', id: sp.ref });
      return;
    }
    hide();
    if (sp.kind === 'client') stops.goNow({ name: sp.title, address: sp.address, phone: sp.phone });
    else stops.goPlace({ name: sp.title, address: sp.address }, { remember: !isFixedId(sp.id) });
  };
  const startAssign = (slot: AssignSlot) => {
    setAssign(slot);
    setNotice(null);
    setQuery('');
    requestAnimationFrame(() => input.current?.focus());
  };

  const q = norm(query.trim());
  const matchingRoutes = q ? stops.saved.filter((r) => norm(r.name).includes(q)) : [];
  const results: MockClient[] = q
    ? CLIENTS.filter((x) => norm(`${x.tradeName} ${x.name} ${x.address} ${x.district}`).includes(q))
    : [];
  // App instalado com o Kyte logado: os clientes da busca são os do Kyte.
  const kyte = useKyteNames(query, open && q !== '');
  const [notice, setNotice] = useState<string | null>(null);
  const toStop = (st: ExternalStop) => {
    if (assign) return saveFixed(assign, st);
    hide();
    stops.goNow(st);
  };
  const pickKyte = (name: string) => {
    const known = findCustomer(name);
    const address = known ? customerAddress(known) : null;
    if (known && address) {
      toStop({ name: known.name, address, phone: known.phone });
      return;
    }
    if (known) {
      setNotice(`${name} não tem endereço cadastrado no Kyte.`);
      return;
    }
    setNotice(`Buscando o endereço de ${name}…`);
    kyteAgent
      .openClient(name)
      .then(({ client }) => {
        if (!client?.address) {
          setNotice(`${name} não tem endereço cadastrado no Kyte.`);
          return;
        }
        setNotice(null);
        toStop({ name: client.name || name, address: client.address, phone: client.phone });
      })
      .catch((e: Error) => setNotice(e.message));
  };
  const clientRows = kyte.names
    ? kyte.names.slice(0, 8).map((name) => ({
        key: name,
        title: name,
        sub: 'Cliente do Kyte',
        onPress: () => pickKyte(name),
      }))
    : results.map((x) => ({
        key: x.id,
        title: x.tradeName,
        sub: x.address,
        onPress: () => pickMock(x.id),
      }));
  const pickMock = (id: string) => {
    const x = CLIENTS.find((k) => k.id === id);
    if (assign && x) return saveFixed(assign, { address: fromClient(x).address, ref: x.id });
    go(id);
  };
  const pickQuick = (x: QuickClient) =>
    'kyte' in x.pick ? pickKyte(x.pick.kyte) : pickMock(x.pick.mock);
  const saveFixedOff = (slot: FixedSlot) => {
    places.setFixed(slot, null);
    setAssign(null);
  };
  const placeSearch = usePlaceSearch(open ? query : '');

  const openH = maxHeight;
  const width = p.interpolate({ inputRange: [0, 1], outputRange: [CLOSED.w, OPEN.w] });
  const height = p.interpolate({ inputRange: [0, 1], outputRange: [CLOSED.h, openH] });
  const radius = p.interpolate({ inputRange: [0, 1], outputRange: [CLOSED.r, OPEN.r] });
  // Os elementos de dentro: só aparecem no fim da abertura e somem logo no começo do fechar.
  const bodyOpacity = p.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, 0, 1] });
  const bodyShift = p.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  const cancelOpacity = p.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 0, 1] });
  // Desfoque de movimento: máximo no meio da mudança de forma, nenhum nas pontas.
  const { live: blurLive, filter: webBlur, opacity: blurOpacity } = useMotionBlur(p, 6);

  return (
    <>
      {/* Aberta, tocar em qualquer outro lugar do mapa fecha a busca (pedido de 27/11/2026). */}
      {open && (
        <Pressable
          accessibilityLabel="Fechar busca"
          onPress={hide}
          style={StyleSheet.absoluteFill}
        />
      )}
      <Animated.View
        style={[
          styles.shell,
          { width, height, borderRadius: radius, borderColor: c.material.border },
        ]}
      >
        <Blur radius={44} tint={c.material.tint} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: c.material.fallback }]} />

        <Animated.View style={[{ flex: 1 }, webBlur as object]}>
          {/* Campo de busca: o mesmo na pílula e no topo do cartão. */}
          <Touchable
            accessibilityRole="search"
            accessibilityLabel="Buscar cliente ou endereço"
            onPress={show}
            disabled={open}
            scaleTo={open ? 1 : 0.98}
            style={styles.field}
          >
            <Icon name="search" size={34} color={c.textSecondary} />
            {open ? (
              <TextInput
                ref={input}
                value={query}
                onChangeText={setQuery}
                placeholder={
                  assign
                    ? assign === 'new'
                      ? 'Endereço do favorito'
                      : `Endereço de ${FIXED_LABEL[assign]}`
                    : 'Buscar cliente ou endereço'
                }
                placeholderTextColor={c.textSecondary}
                autoCorrect={false}
                style={[
                  type.body,
                  styles.input,
                  { color: c.text },
                  (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as object,
                ]}
              />
            ) : (
              <Text variant="body" tone="secondary" style={styles.placeholder} numberOfLines={1}>
                Buscar cliente ou endereço
              </Text>
            )}
            {open && (
              <Animated.View style={{ opacity: cancelOpacity }}>
                <Touchable accessibilityRole="button" onPress={hide} style={styles.cancel}>
                  <Text variant="headline" tone="accent" style={{ fontSize: 28, lineHeight: 34 }}>
                    Cancelar
                  </Text>
                </Touchable>
              </Animated.View>
            )}
          </Touchable>

          {open && (
            <Animated.View
              style={[
                styles.body,
                { opacity: bodyOpacity, transform: [{ translateY: bodyShift }] },
              ]}
            >
              <SheetLock.Provider value={setDragging}>
                <ScrollView
                  showsHorizontalScrollIndicator={false}
                  scrollEnabled={!dragging}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ gap: spacing[5], paddingBottom: PAD }}
                >
                  {/* Trocar de conteúdo (início, rotas, resultados) tem a transição da aba do celular. */}
                  {assign && (
                    <View style={styles.assignHead}>
                      <Text variant="body" tone="secondary" style={{ flex: 1, fontSize: 26 }}>
                        Escolha um cliente ou lugar para {slotLabel(assign)}.
                      </Text>
                      {assign !== 'new' && fixedNow[assign] && (
                        <Touchable
                          accessibilityRole="button"
                          onPress={() => saveFixedOff(assign)}
                          style={styles.cancel}
                        >
                          <Text variant="headline" color={c.danger} style={{ fontSize: 26 }}>
                            Remover
                          </Text>
                        </Touchable>
                      )}
                    </View>
                  )}
                  {draft && (
                    <NewFavorite
                      big
                      address={draft.address}
                      onCancel={() => setDraft(null)}
                      onSave={(name) => {
                        places.addFavorite({ title: name, ...draft });
                        setDraft(null);
                      }}
                    />
                  )}
                  <Swap
                    id={q ? 'results' : view}
                    dir={!q && view === 'home' ? -1 : 1}
                    style={[{ gap: spacing[5] }, draft ? { display: 'none' } : null]}
                  >
                    {q ? (
                      <>
                        {/* Lugares: ruas, bairros, lojas... (pedido de 01/12/2026). */}
                        <Text variant="title2" style={styles.section}>
                          Lugares
                        </Text>
                        {placeSearch.places.length === 0 ? (
                          <Text variant="body" tone="secondary">
                            {placeSearch.loading || query.trim().length < 3
                              ? 'Procurando lugares…'
                              : 'Nenhum lugar encontrado.'}
                          </Text>
                        ) : (
                          <OptionGroup outerRadius={OPEN.r} outerPadding={PAD}>
                            {placeSearch.places.map((x, i) => (
                              <OptionRow
                                key={x.label}
                                first={i === 0}
                                big
                                icon="location"
                                title={x.title}
                                sub={[x.distance, x.sub].filter(Boolean).join(' · ')}
                                onPress={() => {
                                  if (assign) return saveFixed(assign, { address: x.label });
                                  hide();
                                  stops.goPlace({ name: x.title, address: x.label });
                                }}
                              />
                            ))}
                          </OptionGroup>
                        )}

                        <Text variant="title2" style={styles.section}>
                          Clientes
                        </Text>
                        {notice && (
                          <Text variant="body" tone="secondary">
                            {notice}
                          </Text>
                        )}
                        {clientRows.length === 0 ? (
                          <Text variant="body" tone="secondary">
                            {kyte.loading
                              ? 'Procurando nos clientes do Kyte…'
                              : 'Nenhum cliente encontrado.'}
                          </Text>
                        ) : (
                          <OptionGroup outerRadius={OPEN.r} outerPadding={PAD}>
                            {clientRows.map((x, i) => (
                              <OptionRow
                                key={x.key}
                                first={i === 0}
                                big
                                icon="storefront"
                                title={x.title}
                                sub={x.sub}
                                onPress={x.onPress}
                              />
                            ))}
                          </OptionGroup>
                        )}

                        <Text variant="title2" style={styles.section}>
                          Rotas
                        </Text>
                        {matchingRoutes.length === 0 ? (
                          <Text variant="body" tone="secondary">
                            Nenhuma rota encontrada.
                          </Text>
                        ) : (
                          <OptionGroup outerRadius={OPEN.r} outerPadding={PAD}>
                            {matchingRoutes.map((r, i) => (
                              <OptionRow
                                key={r.id}
                                first={i === 0}
                                big
                                icon="map"
                                title={r.name}
                                sub={`${r.ids.length + r.stops.length} ${
                                  r.ids.length + r.stops.length === 1 ? 'parada' : 'paradas'
                                } · ${r.when}`}
                                onPress={() => {
                                  setPick(r.id);
                                  setQuery('');
                                  setView('routes');
                                }}
                              />
                            ))}
                          </OptionGroup>
                        )}
                      </>
                    ) : view === 'routes' ? (
                      <>
                        {!picked && (
                          <Touchable
                            accessibilityRole="button"
                            onPress={() => {
                              setView('home');
                              setPick(undefined);
                            }}
                            style={styles.back}
                          >
                            <Icon name="chevron-back" size={32} color={c.accent} />
                            <Text variant="headline" tone="accent" style={{ fontSize: 28 }}>
                              Voltar
                            </Text>
                          </Touchable>
                        )}
                        <SavedRoutes
                          initialPick={pick}
                          onStart={hide}
                          onPickChange={setPicked}
                          outerRadius={OPEN.r}
                          outerPadding={PAD}
                        />
                      </>
                    ) : (
                      <>
                        {/* Busca reorganizada (01/12/2026): "Escolher cliente" e "Rotas
                            montadas" já estão no cartão da direita, então aqui ficam os
                            favoritos, a lista rápida de clientes e os recentes. */}
                        <Favorites
                          big
                          title="Favoritos"
                          routeSub={stops.saved[0] ? 'Começar' : 'Nenhuma montada'}
                          onRoute={() => {
                            setPick(stops.saved[0]?.id);
                            setView('routes');
                          }}
                          onGo={goSaved}
                          onAssign={startAssign}
                          onCreate={() => startAssign('new')}
                        />
                        <QuickClients
                          big
                          limit={4}
                          notice={notice}
                          onPick={pickQuick}
                          groupStyle={{
                            backgroundColor: t.group,
                            borderRadius: INNER,
                          }}
                        />
                        <RecentPlaces
                          big
                          onGo={goSaved}
                          groupStyle={{ backgroundColor: t.group, borderRadius: INNER }}
                        />
                        <OptionGroup outerRadius={OPEN.r} outerPadding={PAD}>
                          <OptionRow
                            first
                            big
                            icon="share-outline"
                            title="Compartilhar localização"
                            sub="Mandar onde estou pelo WhatsApp"
                            onPress={() => void shareMyLocation()}
                          />
                        </OptionGroup>
                      </>
                    )}
                  </Swap>
                </ScrollView>
              </SheetLock.Provider>
            </Animated.View>
          )}
        </Animated.View>

        {/* Desfoque de movimento por cima de tudo durante a mudança de forma. */}
        {blurLive && (
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { opacity: blurOpacity }]}
          >
            <Blur radius={18} tint={c.material.tint} />
          </Animated.View>
        )}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  shell: {
    position: 'absolute',
    top: layout.gutter,
    left: layout.gutter,
    overflow: 'hidden',
    borderWidth: 1,
  },
  field: {
    height: CLOSED.h,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingLeft: spacing[6],
    paddingRight: spacing[3],
  },
  placeholder: { flex: 1, fontSize: 28, lineHeight: 34 },
  input: { flex: 1, minWidth: 0, height: '100%', fontSize: 28 },
  cancel: { height: 72, justifyContent: 'center', paddingHorizontal: spacing[3] },
  body: { flex: 1, paddingHorizontal: PAD, paddingTop: spacing[2] },
  section: { fontSize: 30, lineHeight: 36, marginTop: spacing[2] },
  shortcuts: { flexDirection: 'row', gap: spacing[4] },
  shortcut: {
    flex: 1,
    alignItems: 'center',
    gap: spacing[2],
    paddingVertical: spacing[4],
    borderRadius: INNER,
  },
  circle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assignHead: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', height: 64 },
});
