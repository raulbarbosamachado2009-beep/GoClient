import { can } from '@goclient/core';
import { useRouter } from 'expo-router';
import { type ComponentRef, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { MAPS_ENABLED } from '../integrations/env';
import { usePhone, useSystemInsets } from '../layout/form-factor';
import { ClientIsland, DestinationIsland } from '../map/island-map';
import { LiveMap, type MapPin } from '../map/live-map';
import { rememberMap, useMapNav } from '../map/map-nav';
import { NavCard } from '../map/nav-card';
import {
  secondsToFirstStop,
  type Guidance as TurnGuidance,
  useTurnByTurn,
} from '../map/navigation';
import { PannableMap } from '../map/pannable-map';
import { ExploreSheet, RouteSheet, type TripInfo } from '../map/phone-sheet';
import { RouteLoading } from '../map/route-loading';
import {
  formatArrival,
  formatDuration,
  formatKm,
  formatStepDistance,
  type LatLng,
} from '../map/routing';
import { ShareHost } from '../map/share-host';
import { useStops } from '../map/stops';
import { districtOf, publishTrip } from '../map/trip';
import { useCarPosition, useClientPlaces, useLiveRoute } from '../map/use-live-map';
import { CLIENT_FOCUS, DAY_FOCUS, type MapMode, USER } from '../map/world';
import { CLIENTS, type MockClient } from '../mocks/data';
import {
  clearIslandActivity,
  setIslandActivity,
  setIslandOpen,
  setIslandTrip,
} from '../shell/island';
import { useKeptParams } from '../shell/kept-context';
import { concentric, layout, spacing, useColors } from '../theme';
import { BlurArea, BlurTargetProvider } from '../ui/blur-target';
import { Appear, appleEase, Presence, Swap, useMotionBlur } from '../ui/motion';
import { Blur, Button, Icon, type IconName, Material, Text, Touchable } from '../ui/primitives';

/**
 * Tela inicial (Mapa): o mapa ocupa todo o fundo e os painéis flutuam por cima com
 * material translúcido. `?rota=cliente&id=c1` mostra a rota até um cliente;
 * `?rota=dia` mostra a rota do dia.
 */
/** Pop-up "Calculando a melhor rota": tempo mínimo na tela e limite se a rota demorar. */
const START_MIN_MS = 1600;
const START_MAX_MS = 12000;

export default function MapScreen() {
  const phone = usePhone();
  const { rota, id } = useKeptParams<{ rota?: string; id?: string }>();
  const mode: MapMode = rota === 'dia' ? 'day' : rota === 'cliente' ? 'client' : 'explore';
  useEffect(() => rememberMap({ rota, id }), [rota, id]);
  const [stop, setStop] = useState(0);
  const target = mode === 'explore' ? USER : mode === 'day' ? DAY_FOCUS : CLIENT_FOCUS;

  // Rota do dia: os clientes planejados + os postos na rota pelo Kyte ou pela Havena.
  const stops = useStops();
  // Regra 3: na multimídia a rota não é montada, mas as paradas podem ser reordenadas.
  const canReorder = can(
    { role: 'seller', platform: phone ? 'mobile' : 'automotive', channel: 'manual' },
    'route',
    'reorder',
  ).allowed;
  const plannedDay = stops.dayIds
    .map((cid) => stops.find(cid))
    .filter((x): x is MockClient => x !== null);
  const picked = stops.find(id);

  // Mapa real (compilação com a chave do OpenRouteService): GPS, endereços e rota.
  const live = MAPS_ENABLED;
  const c = useColors();
  const { position, heading } = useCarPosition(live);
  // Navegação dentro do GoClient (voz e câmera seguindo o carro).
  const [navigating, setNavigating] = useState(false);
  const [arrivedAt, setArrivedAt] = useState<string | null>(null);
  // Trajeto iniciado: a ilha do celular não abre inteira (o motorista olha o mapa).
  useEffect(() => {
    setIslandTrip(navigating);
    return () => setIslandTrip(false);
  }, [navigating]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: troca de destino encerra a navegação
  useEffect(() => {
    setNavigating(false);
    setArrivedAt(null);
    // `?rota=dia&id=…` (escolhido na lista "Rota"): começa naquela parada.
    setStop(mode === 'day' && id ? Math.max(0, stops.dayIds.indexOf(id)) : 0);
  }, [mode, id]);
  const places = useClientPlaces(live ? [...CLIENTS, ...stops.extra] : [], live);
  const targets = mode === 'day' ? plannedDay : mode === 'client' && picked ? [picked] : [];
  const located = targets.filter((t) => places[t.id]);
  const { route, error: routeError } = useLiveRoute(
    live && mode !== 'explore' ? position : null,
    located.map((t) => places[t.id] as LatLng),
    // Ordem escolhida pelo usuário (lista "Rota") vale mais que a otimizada.
    mode === 'day' && !stops.manual,
  );
  // Na rota do dia, segue a melhor ordem calculada (o último cliente continua o último),
  // a não ser que o usuário tenha reordenado as paradas.
  const routeClients =
    live && mode === 'day' && !stops.manual && route && located.length > 1
      ? [
          ...route.order.map((i) => located[i] as MockClient),
          located[located.length - 1] as MockClient,
        ]
      : plannedDay;

  // Sem rota e sem cliente escolhido (ex.: primeira entrada no app), o cartão convida o
  // usuário a escolher para onde ir.
  const client =
    mode === 'day' ? (routeClients[wrap(stop, routeClients.length)] as MockClient) : picked;

  const pins: MapPin[] =
    mode === 'explore'
      ? CLIENTS.filter((x) => places[x.id]).map((x) => ({
          id: x.id,
          coordinate: places[x.id] as LatLng,
          label: x.name.charAt(0),
          kind: 'client',
        }))
      : routeClients
          .filter((x) => places[x.id])
          .map((x, i) => ({
            id: x.id,
            coordinate: places[x.id] as LatLng,
            label: mode === 'day' ? String(i + 1) : undefined,
            kind: 'stop',
          }));
  // Navegação: uma rota do carro até as paradas que faltam, na ordem já escolhida. Recalcula
  // só quando o carro sai do caminho ou quando chega numa parada.
  const from = mode === 'day' ? wrap(stop, routeClients.length) : 0;
  const remaining =
    mode === 'day'
      ? routeClients
          .slice(from)
          .map((x) => places[x.id])
          .filter((p): p is LatLng => !!p)
      : client && places[client.id]
        ? [places[client.id] as LatLng]
        : [];
  const nav = useLiveRoute(navigating ? position : null, navigating ? remaining : [], false, true);
  const onArrive = useCallback(
    (k: number) => {
      const reached = mode === 'day' ? routeClients[from + k] : client;
      setArrivedAt(reached?.tradeName ?? null);
      if (mode === 'day' && from + k + 1 < routeClients.length) setStop(from + k + 1);
      else setNavigating(false);
    },
    [mode, routeClients, from, client],
  );
  const guidance = useTurnByTurn({ route: nav.route, position, active: navigating, onArrive });
  const navigate = () => {
    setArrivedAt(null);
    setNavigating(true);
  };
  // "Ir" em "Começar rota?": o pop-up "Calculando a melhor rota" fica até a rota real estar
  // pronta (no Preview, um tempo curto) e então a navegação começa.
  const routeReady = !live || !!route || !!routeError || !position;
  // biome-ignore lint/correctness/useExhaustiveDependencies: depende só do início e da rota pronta
  useEffect(() => {
    if (stops.starting === null) return;
    const elapsed = Date.now() - stops.starting;
    const wait = Math.max(0, (routeReady ? START_MIN_MS : START_MAX_MS) - elapsed);
    const t = setTimeout(() => {
      stops.doneStarting();
      setArrivedAt(null);
      setNavigating(true);
    }, wait);
    return () => clearTimeout(t);
  }, [stops.starting, routeReady]);
  const shownRoute = navigating ? (nav.route ?? route) : route;
  const liveStatus = !position
    ? 'Aguardando o GPS…'
    : (navigating ? nav.error : routeError)
      ? ((navigating ? nav.error : routeError) as string)
      : arrivedAt
        ? `Você chegou: ${arrivedAt}`
        : navigating
          ? nav.rerouting
            ? 'Você saiu do caminho. Recalculando…'
            : 'Calculando o caminho…'
          : !route
            ? located.length < targets.length
              ? 'Localizando o endereço…'
              : 'Calculando o caminho…'
            : 'Pronto para navegar, com voz';

  const mapArea = useRef<ComponentRef<typeof View>>(null);
  const _router = useRouter();
  const mapNav = useMapNav();
  // Dados da viagem: da rota real (OpenRouteService) ou os de exemplo do Preview.
  const left = guidance
    ? { s: guidance.remainingSeconds, m: guidance.remainingMeters }
    : shownRoute
      ? { s: shownRoute.durationSeconds, m: shownRoute.distanceMeters }
      : null;
  const liveTime = live && left ? formatDuration(left.s) : null;
  const trip: TripInfo =
    live && left && liveTime
      ? {
          arrival: formatArrival(left.s),
          duration: liveTime,
          km: formatKm(left.m),
        }
      : live
        ? // App real com a rota ainda sendo calculada: sem número inventado.
          { arrival: '—', duration: { value: '—', unit: 'min' }, km: '—' }
        : mode === 'day'
          ? { arrival: '11:58', duration: { value: '1:12', unit: 'hrs' }, km: '24,6' }
          : { arrival: '09:59', duration: { value: '18', unit: 'min' }, km: '7,4' };
  // Cliente anterior/próximo da rota do dia: só quando existe um para aquele lado (o
  // primeiro não tem "anterior", o último não tem "próximo"; antes a fila dava a volta).
  const at = wrap(stop, routeClients.length);
  const goNext = mode === 'day' && at < routeClients.length - 1 ? () => setStop(at + 1) : undefined;
  const goPrevious = mode === 'day' && at > 0 ? () => setStop(at - 1) : undefined;
  const stopLabel =
    mode === 'day' && routeClients.length > 1
      ? `Parada ${wrap(stop, routeClients.length) + 1} de ${routeClients.length}`
      : undefined;

  // Conta ao Lucas quem é a próxima parada e quanto falta para chegar nela ("Lucas, avisa
  // o próximo cliente"). No Preview (sem mapa real), um tempo de exemplo.
  const firstStop = mode !== 'day' || wrap(stop, routeClients.length) === 0;
  const nextSeconds = !live
    ? mode === 'day'
      ? 6 * 60
      : 18 * 60
    : guidance
      ? guidance.toStopSeconds
      : route && firstStop
        ? secondsToFirstStop(route)
        : null;
  const nextMinute = nextSeconds === null ? null : Math.round(nextSeconds / 30);
  // biome-ignore lint/correctness/useExhaustiveDependencies: publica quando parada ou tempo mudam
  useEffect(() => {
    publishTrip(
      client
        ? {
            next: { name: client.name, district: districtOf(client), phone: client.phone },
            secondsToNext: nextSeconds,
            navigating,
            at: Date.now(),
          }
        : null,
    );
  }, [client?.id, nextMinute, navigating]);

  // Linha de progresso da ilha (multimídia): quanto do caminho até a parada já foi feito,
  // pela distância que falta comparada com a do início da navegação. No Preview, um exemplo.
  const startMeters = useRef<number | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: recomeça a cada navegação/parada
  useEffect(() => {
    startMeters.current = null;
  }, [navigating, client?.id]);
  const toStop = guidance ? guidance.remainingMeters : null;
  if (navigating && toStop !== null && startMeters.current === null) startMeters.current = toStop;
  const progress = !navigating
    ? 0
    : !live
      ? 0.34
      : toStop !== null && startMeters.current
        ? 1 - toStop / startMeters.current
        : 0;

  const islandPanel = client ? (
    <ClientIsland
      key={client.id}
      client={client}
      stopLabel={stopLabel}
      // Só o tempo que falta para chegar (rodada 3: saíram "A caminho" e "Parada 1
      // de 5").
      status={
        arrivedAt
          ? 'Você chegou'
          : nextSeconds !== null
            ? `${Math.max(1, Math.round(nextSeconds / 60))} min`
            : '— min'
      }
      progress={arrivedAt ? 1 : progress}
      navigating={navigating}
      queue={mode === 'day' ? routeClients : []}
      current={wrap(stop, routeClients.length)}
      onPick={setStop}
      onReorder={
        mode === 'day' && canReorder
          ? (ids) => {
              stops.reorder(ids);
              setStop(Math.max(0, ids.indexOf(client.id)));
            }
          : undefined
      }
      onNext={goNext}
      onPrevious={goPrevious}
      onClose={() => {
        setIslandOpen(false);
        mapNav();
      }}
    />
  ) : (
    <DestinationIsland onDone={() => setIslandOpen(false)} />
  );
  const islandFeed = (
    <MapIsland
      client={client ?? null}
      trip={live && !left ? null : trip}
      navigating={navigating}
      arrivedAt={arrivedAt}
      starting={stops.starting !== null}
      calculating={live && !!client && !shownRoute && !!position}
      // Celular sem cliente: sem painel (a aba puxável já faz a busca e as rotas).
      panel={phone && !client ? undefined : islandPanel}
    />
  );

  // Celular em pé: mapa aberto + aba puxável (estilo Apple Maps) no lugar dos cartões.
  if (phone) {
    return (
      <View style={{ flex: 1 }}>
        <BlurArea targetRef={mapArea} style={StyleSheet.absoluteFill}>
          {live ? (
            <LiveMap
              dark={c.mode === 'dark'}
              user={position}
              heading={heading}
              path={shownRoute?.path ?? []}
              pins={pins}
              follow={navigating}
            />
          ) : (
            <PannableMap mode={mode} focus={{ x: target.x, y: target.y + 220 }} />
          )}
        </BlurArea>
        <BlurTargetProvider value={mapArea}>
          {/* Entrar ou sair de uma rota: a orientação no topo e as abas trocam com fade e um
              pequeno deslocamento, sem corte seco. */}
          <Presence show={mode !== 'explore'} distance={-24} style={StyleSheet.absoluteFill}>
            {live ? (
              <LiveGuidance
                to={client?.tradeName ?? ''}
                status={liveStatus}
                guidance={guidance}
                trip={client ? trip : undefined}
              />
            ) : (
              <Guidance trip={client ? trip : undefined} />
            )}
          </Presence>
          <Presence show={!client} distance={60} style={StyleSheet.absoluteFill}>
            <ExploreSheet />
          </Presence>
          {/* Navegando: o cartão do cliente vira o cartão compacto da navegação (um botão só
              para encerrar, recolhe sozinho e cresce ao toque). */}
          <Presence show={!!client && navigating} distance={60} style={StyleSheet.absoluteFill}>
            {client && navigating ? (
              <NavCard
                client={client}
                stopLabel={stopLabel}
                secondsToArrive={nextSeconds}
                onStop={() => setNavigating(false)}
                // Mesmas opções do cartão da multimídia (pedido de 01/12/2026).
                queue={mode === 'day' ? routeClients : []}
                onPick={(pickedId) =>
                  setStop(
                    Math.max(
                      0,
                      routeClients.findIndex((x) => x.id === pickedId),
                    ),
                  )
                }
                onReorder={
                  mode === 'day' && canReorder
                    ? (ids) => {
                        stops.reorder(ids);
                        setStop(Math.max(0, ids.indexOf(client.id)));
                      }
                    : undefined
                }
                onNext={goNext}
                onPrevious={goPrevious}
              />
            ) : null}
          </Presence>
          <Presence show={!!client && !navigating} distance={60} style={StyleSheet.absoluteFill}>
            {client && !navigating ? (
              <RouteSheet
                client={client}
                stopLabel={stopLabel}
                trip={trip}
                // Um cliente só (fora da rota do dia): a lista não mostra outros clientes.
                queue={mode === 'day' ? routeClients : []}
                onReorder={(ids) => {
                  stops.reorder(ids);
                  if (mode === 'day') setStop(Math.max(0, ids.indexOf(client.id)));
                }}
                onPick={(pickedId) => {
                  if (mode === 'day') {
                    setStop(
                      Math.max(
                        0,
                        routeClients.findIndex((x) => x.id === pickedId),
                      ),
                    );
                    return;
                  }
                  // Fora da rota do dia: fixa a ordem mostrada e abre a rota naquela parada.
                  stops.reorder(plannedDay.map((x) => x.id));
                  mapNav({ rota: 'dia', id: pickedId });
                }}
                onNext={goNext}
                onPrevious={goPrevious}
                onNavigate={() =>
                  mode === 'explore' ? mapNav({ rota: 'cliente', id: client.id }) : navigate()
                }
                navigating={navigating}
                onStopNavigation={() => setNavigating(false)}
                onEnd={() => mapNav()}
              />
            ) : null}
          </Presence>
        </BlurTargetProvider>
        <RouteLoading show={stops.starting !== null} />
        {islandFeed}
        <ShareHost />
      </View>
    );
  }

  // Multimídia (02/12/2026): o mapa ocupa a tela inteira, entre a ilha dinâmica do
  // cabeçalho e o menu do rodapé. O cartão do cliente e a busca saíram do mapa (pedido de
  // 02/12/2026): o destino aparece na ilha e, tocando nela, ela abre com "Para onde vamos?"
  // (escolher cliente ou rota montada) ou com o cliente da rota (Situação, Lista, WhatsApp).
  return (
    <View style={{ flex: 1 }}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: c.fill }]}>
        <BlurArea targetRef={mapArea} style={StyleSheet.absoluteFill}>
          {live ? (
            <LiveMap
              dark={c.mode === 'dark'}
              user={position}
              heading={heading}
              path={shownRoute?.path ?? []}
              pins={pins}
              follow={navigating}
              // Em rota a orientação ocupa o canto de cima: o botão desce para baixo dela.
              controlsTop={mode === 'explore' ? layout.headerHeight : CARD_TOP + 150}
            />
          ) : (
            <PannableMap mode={mode} focus={{ x: target.x, y: target.y }} />
          )}
        </BlurArea>
      </View>
      {/* Os cartões por cima desfocam o mapa (no Android, ver ui/blur-target.tsx). */}
      <View pointerEvents="box-none" style={styles.mapOverlay}>
        <BlurTargetProvider value={mapArea}>
          <Presence show={mode !== 'explore'} distance={16} style={StyleSheet.absoluteFill}>
            {/* Cartão da manobra (antes do "Ir", o destino), com a setinha que mostra
                chegada, tempo e distância. */}
            {live ? (
              <LiveGuidance
                to={client?.tradeName ?? ''}
                status={liveStatus}
                guidance={guidance}
                trip={client ? trip : undefined}
              />
            ) : (
              <Guidance
                to={client?.tradeName || client?.name}
                navigating={navigating}
                trip={client ? trip : undefined}
              />
            )}
            <TripBar
              navigating={navigating}
              onNavigate={navigate}
              onStop={() => setNavigating(false)}
            />
          </Presence>
        </BlurTargetProvider>
      </View>
      <MapIsland
        client={client ?? null}
        trip={live && !left ? null : trip}
        navigating={navigating}
        arrivedAt={arrivedAt}
        starting={stops.starting !== null}
        calculating={live && !!client && !shownRoute && !!position}
        panel={islandPanel}
      />
      <ShareHost />
    </View>
  );
}

/**
 * Conta para a ilha dinâmica o que o Mapa está fazendo (multimídia). Com um destino, a linha
 * de cima é SEMPRE chegada, tempo e km (rodada 2: saíram do cartão da manobra) e a de baixo,
 * o cliente. Os quadradinhos de carregamento só aparecem calculando a rota. Escolher um
 * destino ou começar uma rota fecha a ilha aberta, para o mapa aparecer.
 */
function MapIsland({
  client,
  trip,
  navigating,
  arrivedAt,
  starting,
  calculating,
  panel,
}: {
  client: MockClient | null;
  /** Chegada, tempo e distância (null enquanto a rota real é calculada). */
  trip: TripInfo | null;
  navigating: boolean;
  arrivedAt: string | null;
  starting: boolean;
  calculating: boolean;
  panel: ReactNode;
}) {
  const name = client ? client.tradeName || client.name : '';
  const time = trip ? `${trip.duration.value} ${trip.duration.unit}` : '';
  useEffect(() => {
    setIslandActivity(
      starting
        ? { section: 'mapa', sub: 'Rota', title: 'Calculando a melhor rota', icon: 'loader' }
        : arrivedAt
          ? { section: 'mapa', sub: 'Você chegou', title: arrivedAt, icon: 'lucas', panel }
          : !client
            ? { section: 'mapa', sub: 'Mapa', title: 'Para onde vamos?', icon: 'lucas', panel }
            : calculating || !trip
              ? {
                  section: 'mapa',
                  sub: 'Calculando o caminho…',
                  title: name,
                  icon: 'loader',
                  panel,
                }
              : {
                  section: 'mapa',
                  sub: `Chegada ${trip.arrival}`,
                  detail: `${time} · ${trip.km} km`,
                  title: name,
                  icon: 'lucas',
                  panel,
                },
    );
  });
  useEffect(() => () => clearIslandActivity('mapa'), []);
  // Passar de cliente pelas setas ou pela Lista mantém a ilha aberta (o cartão novo entra
  // com a transição); só chegar/sair de um destino, começar rota ou navegar fecha.
  const hasClient = !!client;
  // biome-ignore lint/correctness/useExhaustiveDependencies: fecha só nessas mudanças
  useEffect(() => setIslandOpen(false), [hasClient, starting, navigating]);
  return null;
}

function Guidance({
  trip,
  to,
  navigating = true,
}: {
  trip?: TripInfo;
  /** Destino (multimídia, antes do "Ir": o cartão mostra o destino em vez da manobra). */
  to?: string;
  navigating?: boolean;
}) {
  const phone = usePhone();
  const system = useSystemInsets();
  const c = useColors();
  return (
    <Appear
      delay={60}
      fade={false}
      style={phone ? [PHONE.top, { top: layout.gutter + system.top }] : styles.topLeft}
    >
      <GuidanceShell trip={trip}>
        {navigating || !to ? (
          <View style={styles.maneuver}>
            <Icon name="return-up-forward" size={phone ? 48 : 64} color={c.text} />
            <View style={{ flex: phone ? 1 : undefined }}>
              <Text
                variant="largeTitle"
                style={phone ? { fontSize: 40, lineHeight: 46 } : { fontSize: 48, lineHeight: 54 }}
              >
                350 m
              </Text>
              <Text variant="headline" tone="secondary" numberOfLines={1}>
                Av. das Palmeiras
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.maneuver}>
            <Icon name="navigate" size={56} color={c.accent} />
            <View style={{ flexShrink: 1 }}>
              <Text variant="title2" numberOfLines={1}>
                {to}
              </Text>
              <Text variant="headline" tone="secondary" numberOfLines={1}>
                Pronto para navegar, com voz
              </Text>
            </View>
          </View>
        )}
      </GuidanceShell>
    </Appear>
  );
}

/**
 * Casca do cartão da manobra. Celular: chegada, tempo e distância sempre embaixo. Multimídia:
 * só a manobra (chegada, tempo e km ficam na ilha dinâmica desde 02/12/2026).
 */
function GuidanceShell({
  trip,
  maxWidth,
  children,
}: {
  trip?: TripInfo;
  maxWidth?: number;
  children: ReactNode;
}) {
  const phone = usePhone();
  if (phone)
    return (
      <Material style={trip ? styles.guidanceStack : styles.guidance}>
        {children}
        {trip && <TripStrip trip={trip} />}
      </Material>
    );
  // Multimídia (rodada 2 da ilha, 02/12/2026): chegada, tempo e km ficam sempre na ilha
  // dinâmica; o cartão da manobra fica só com a manobra.
  return (
    <Material style={[styles.guidanceCar, maxWidth ? { maxWidth } : null]}>{children}</Material>
  );
}

/**
 * Celular: chegada, tempo e distância dentro do cartão da manobra (no topo), em três colunas
 * iguais separadas por traços finos — cabem em qualquer largura sem quebrar.
 */
function TripStrip({ trip, car = false }: { trip: TripInfo; car?: boolean }) {
  const c = useColors();
  const items = [
    { value: trip.arrival, label: 'chegada' },
    { value: trip.duration.value, label: trip.duration.unit },
    { value: trip.km, label: 'km' },
  ];
  return (
    <View style={[styles.strip, { borderTopColor: c.separator }]}>
      {items.map((it, i) => (
        <View
          key={it.label}
          style={[
            styles.stripItem,
            // Multimídia: valor em cima e nome embaixo (cabe sem cortar "chegada").
            car && styles.stripItemCar,
            i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.separator },
          ]}
        >
          <Text
            variant="title2"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={car ? { fontSize: 40, lineHeight: 48 } : { fontSize: 30, lineHeight: 36 }}
          >
            {it.value}
          </Text>
          <Text
            variant="callout"
            tone="secondary"
            numberOfLines={1}
            style={{ fontSize: car ? 26 : 21 }}
          >
            {it.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/**
 * Mapa real. Navegando: a próxima manobra (seta, distância e rua), falada em voz alta.
 * Antes: o destino e o estado (GPS, endereço, caminho) com o botão Navegar.
 */
function LiveGuidance({
  to,
  status,
  guidance,
  onNavigate,
  onStop,
  trip,
}: {
  to: string;
  status: string;
  guidance: TurnGuidance | null;
  onNavigate?: () => void;
  onStop?: () => void;
  trip?: TripInfo;
}) {
  const phone = usePhone();
  const system = useSystemInsets();
  const c = useColors();
  const next = guidance?.next;
  return (
    <Appear
      delay={60}
      fade={false}
      style={phone ? [PHONE.top, { top: layout.gutter + system.top }] : styles.topLeft}
    >
      <GuidanceShell trip={trip} maxWidth={phone ? undefined : 820}>
        <View style={styles.maneuver}>
          {next ? (
            <>
              <Icon name={maneuverIcon(next.type)} size={phone ? 48 : 64} color={c.text} />
              <View style={{ flexShrink: 1, flex: phone ? 1 : undefined }}>
                <Text
                  variant="largeTitle"
                  style={
                    phone ? { fontSize: 40, lineHeight: 46 } : { fontSize: 48, lineHeight: 54 }
                  }
                >
                  {formatStepDistance(guidance.toNext)}
                </Text>
                <Text variant="headline" tone="secondary" numberOfLines={2}>
                  {next.name || next.instruction}
                </Text>
              </View>
            </>
          ) : (
            <>
              <Icon name="navigate" size={56} color={c.accent} />
              <View style={{ flexShrink: 1, flex: phone ? 1 : undefined }}>
                <Text variant="title2" numberOfLines={1}>
                  {to}
                </Text>
                <Text variant="headline" tone="secondary" numberOfLines={2}>
                  {status}
                </Text>
              </View>
            </>
          )}
          {onNavigate && <Button label="Navegar" icon="navigate" size="md" onPress={onNavigate} />}
          {onStop && <Button label="Parar" variant="destructive" size="md" onPress={onStop} />}
        </View>
      </GuidanceShell>
    </Appear>
  );
}

/** Seta da manobra (tipos do OpenRouteService, ver map/routing.ts). */
function maneuverIcon(type: number): IconName {
  switch (type) {
    case 0:
    case 2:
      return 'arrow-back';
    case 1:
    case 3:
      return 'arrow-forward';
    case 4:
    case 12:
      return 'return-up-back';
    case 5:
    case 13:
      return 'return-up-forward';
    case 7:
    case 8:
      return 'sync';
    case 9:
      return 'arrow-undo';
    case 10:
      return 'flag';
    default:
      return 'arrow-up';
  }
}

/**
 * Botão da viagem (canto de baixo do mapa, multimídia): "Ir" começa a navegação e, só depois
 * disso, vira "Encerrar". Chegada, tempo e distância ficam no cartão do cliente.
 */
function TripBar({
  navigating,
  onNavigate,
  onStop,
}: {
  navigating: boolean;
  onNavigate: () => void;
  onStop: () => void;
}) {
  return (
    <Appear delay={160} fade={false} distance={40} style={styles.bottomLeft}>
      {/* "Ir" e "Encerrar" ficam sozinhos sobre o mapa, sem a moldura branca (pedido de
          27/11/2026), com fundo sólido e sombra leve para ter contraste. */}
      <Swap id={navigating ? 'stop' : 'go'} dir={navigating ? 1 : -1}>
        {navigating ? (
          <StopButton onPress={onStop} />
        ) : (
          <Button
            label="Ir"
            icon="navigate"
            size="xl"
            style={styles.tripButton}
            onPress={onNavigate}
          />
        )}
      </Swap>
    </Appear>
  );
}

/**
 * "Encerrar" da navegação: depois de 3 s se recolhe num quadrado só com o "×". A forma muda
 * suavemente (largura e conteúdo juntos, como a busca) e passa um desfoque no estilo da Apple
 * durante a troca. Tocar (grande ou recolhido) encerra a navegação.
 */
const STOP_W = 280;
const STOP_H = 100;
function StopButton({ onPress }: { onPress: () => void }) {
  const c = useColors();
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const t = setTimeout(() => {
      Animated.timing(p, {
        toValue: 1,
        duration: 620,
        easing: appleEase,
        // Largura não anda no driver nativo.
        useNativeDriver: false,
      }).start();
    }, 3000);
    return () => {
      clearTimeout(t);
      p.stopAnimation();
    };
  }, [p]);
  const fg = c.danger;
  const bg = c.mode === 'dark' ? '#3B1F1D' : '#FFE7E5';
  const width = p.interpolate({ inputRange: [0, 1], outputRange: [STOP_W, STOP_H] });
  const labelW = p.interpolate({
    inputRange: [0, 0.7],
    outputRange: [150, 0],
    extrapolate: 'clamp',
  });
  const labelO = p.interpolate({
    inputRange: [0, 0.35],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const gap = p.interpolate({ inputRange: [0, 0.7], outputRange: [12, 0], extrapolate: 'clamp' });
  const stopO = p.interpolate({ inputRange: [0, 0.5], outputRange: [1, 0], extrapolate: 'clamp' });
  const xO = p.interpolate({ inputRange: [0.5, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const iconScale = p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.7, 1] });
  // Desfoque de movimento: máximo no meio da troca de forma, nenhum nas pontas.
  const { live: blurLive, filter: webBlur, opacity: blurO } = useMotionBlur(p, 5);
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel="Encerrar navegação"
      onPress={onPress}
      scaleTo={0.96}
    >
      <Animated.View
        style={[
          styles.stop,
          styles.floatShadow,
          { width, backgroundColor: bg, borderRadius: TRIP_R },
        ]}
      >
        <Animated.View style={[styles.stopRow, webBlur as object]}>
          <Animated.View style={{ width: 34, height: 34, transform: [{ scale: iconScale }] }}>
            <Animated.View style={[StyleSheet.absoluteFill, styles.center, { opacity: stopO }]}>
              <Icon name="stop-circle" size={32} color={fg} />
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, styles.center, { opacity: xO }]}>
              <Icon name="close" size={40} color={fg} />
            </Animated.View>
          </Animated.View>
          <Animated.View
            style={{ width: labelW, marginLeft: gap, opacity: labelO, overflow: 'hidden' }}
          >
            <Text variant="headline" color={fg} numberOfLines={1} style={{ width: 150 }}>
              Encerrar
            </Text>
          </Animated.View>
        </Animated.View>
        {blurLive && (
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: blurO }]}>
            <Blur radius={12} tint={c.material.tint} />
          </Animated.View>
        )}
      </Animated.View>
    </Touchable>
  );
}

/**
 * Bordas concêntricas dos cartões da multimídia: raio de dentro = raio de fora − espaçamento.
 * Cartão grande ("Para onde vamos?"): 56 − 24 = 32. Cartão do cliente: 48 − 24 = 24.
 * Barra da viagem: 32 − 16 = 16.
 */
const _WELCOME_R = 48;
const COMPACT_R = 48;
const TRIP_R = layout.radius.xl;
const COMPACT_INNER = concentric(COMPACT_R, spacing[6]);

/** Celular em pé: busca/orientação no topo, cartão embaixo (acima das abas). */
/** Topo do cartão da manobra na multimídia: logo abaixo da faixa preta do cabeçalho. */
const CARD_TOP = 26;

const PHONE = StyleSheet.create({
  top: { position: 'absolute', top: layout.gutter, left: layout.gutter, right: layout.gutter },
  trip: { position: 'absolute', top: 150, left: layout.gutter, right: layout.gutter },
});

const styles = StyleSheet.create({
  placeIcon: { width: 132, height: 132, alignItems: 'center', justifyContent: 'center' },
  // Multimídia (rodada 2): o cartão da manobra no canto de cima à esquerda, no lugar onde
  // ficava a hora (ao lado da ilha), e o "Ir"/"Encerrar" encostado no canto de baixo.
  topLeft: { position: 'absolute', top: CARD_TOP - layout.headerHeight, left: 0 },
  bottomLeft: {
    position: 'absolute',
    bottom: layout.gutter - layout.dockHeight,
    left: 0,
  },
  mapOverlay: {
    position: 'absolute',
    top: layout.headerHeight,
    bottom: layout.dockHeight,
    left: layout.gutter,
    right: layout.gutter,
  },
  maneuver: { flexDirection: 'row', alignItems: 'center', gap: spacing[6] },
  // Celular: manobra em cima e a faixa de chegada/tempo/distância embaixo.
  guidanceStack: {
    paddingTop: spacing[4],
    paddingHorizontal: spacing[5],
    borderRadius: layout.radius.xl,
  },
  strip: {
    flexDirection: 'row',
    marginTop: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  // Valor e rótulo na mesma linha ("11:58 chegada"): a faixa fica com uma linha só de altura.
  stripItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: spacing[2],
    paddingVertical: spacing[3],
    minWidth: 0,
  },
  guidanceCar: {
    minWidth: 540,
    paddingVertical: spacing[5],
    paddingLeft: spacing[6],
    paddingRight: spacing[5],
    borderRadius: layout.radius.xl,
  },
  stripItemCar: { flexDirection: 'column', alignItems: 'center', gap: 0 },
  guidanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[8],
  },
  guidanceToggle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guidance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[6],
    paddingVertical: spacing[5],
    paddingLeft: spacing[6],
    paddingRight: spacing[10],
    borderRadius: layout.radius.xl,
  },
  stop: { height: STOP_H, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  stopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  tripButton: {
    borderRadius: TRIP_R,
    width: STOP_W,
    height: STOP_H,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  floatShadow: {
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  card: { flex: 1, borderRadius: 40, padding: spacing[8] },
  compact: { padding: spacing[6] },
  fitCard: { padding: spacing[6], gap: spacing[4] },
  morph: { borderRadius: COMPACT_R, overflow: 'hidden', borderWidth: 1 },
  wideAction: {
    flex: 1,
    height: 108,
    borderRadius: COMPACT_INNER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
  },
  compactTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 64,
    marginTop: -spacing[2],
    marginBottom: spacing[4],
  },
  topLink: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 64 },
  nextStop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    borderRadius: COMPACT_INNER,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
  },
  queue: { borderRadius: COMPACT_INNER, paddingLeft: spacing[4] },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    minHeight: 104,
    paddingRight: spacing[4],
  },
  queueDot: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactBody: { gap: spacing[5] },
  welcome: {
    flex: 1,
    padding: spacing[6],
    gap: spacing[6],
  },
  welcomeHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  avatarTile: {
    width: 112,
    height: 112,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 22, height: 22, borderRadius: 11 },
  iconTile: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  next: { height: 96, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  stepRow: { flexDirection: 'row', gap: spacing[3] },
  step: {
    width: 116,
    height: 116,
    borderRadius: COMPACT_INNER,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/** Índice circular (aceita negativos): anterior do primeiro volta para o último. */
function wrap(i: number, n: number): number {
  return ((i % n) + n) % n;
}
