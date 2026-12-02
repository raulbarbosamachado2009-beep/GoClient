import Ionicons from '@expo/vector-icons/Ionicons';
import { can } from '@goclient/core';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { openWhatsApp } from '../integrations/contact';
import { kyteAgent } from '../kyte/agent';
import { comandaDate, itemsLine, type OpenSale } from '../kyte/model';
import { customerAddress, findCustomer } from '../kyte/store';
import { CLIENTS, type MockClient, REGIONS } from '../mocks/data';
import {
  Capsule,
  Face,
  Group,
  INNER_R,
  IOS,
  ISLAND_MAX,
  IslandHeader,
  ListRow,
  pt,
  Round,
  RowIcon,
  T,
} from '../shell/island-ui';
import { Stagger, Swap } from '../ui/motion';
import { WhatsAppLogo } from '../whatsapp/brand';
import { useMapNav } from './map-nav';
import { useKyteNames } from './phone-sheet';
import { RouteQueue } from './route-queue';
import { SheetLock } from './sheet-context';
import { money, useCustomerSituation } from './situation';
import { isPlace, type SavedRoute, savedRouteIds, useStops } from './stops';

/**
 * Conteúdo da ilha dinâmica aberta no Mapa da multimídia (02/12/2026, rodada 2), refeito no
 * Design System da Apple (não reaproveita mais os cartões antigos):
 *
 * - `DestinationIsland`: "Para onde vamos?" com duas opções grandes (Cliente e Rotas) e as
 *   telas de escolher cliente, escolher rota e "Começar rota?".
 * - `ClientIsland`: o cliente do destino no estilo das Live Activities (referência do
 *   usuário): situação da viagem em azul, linha de progresso até o cliente, foto, nome e
 *   endereço, e os botões Situação e WhatsApp. Dentro dela, a Situação e a Lista da rota.
 *
 * Nenhuma informação ou opção dos cartões antigos se perdeu: buscar e filtrar clientes,
 * "Ver mais" no Kyte, rotas montadas, reordenar a fila (Regra 3), setas de parada, Lista,
 * Situação, WhatsApp e encerrar o destino.
 */
const CONTENT_MAX = ISLAND_MAX - pt(15) * 2;
const FILTERS = REGIONS.filter((r) => r !== 'Todas');
const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/* ---------------- Para onde vamos? ---------------- */

export function DestinationIsland({ onDone }: { onDone: () => void }) {
  const [view, setView] = useState<'home' | 'clients' | 'routes'>('home');
  return (
    <Swap id={view} dir={view === 'home' ? -1 : 1}>
      {view === 'clients' ? (
        <ClientPick onBack={() => setView('home')} />
      ) : view === 'routes' ? (
        <RoutePick onBack={() => setView('home')} onStart={onDone} />
      ) : (
        <DestinationHome onClients={() => setView('clients')} onRoutes={() => setView('routes')} />
      )}
    </Swap>
  );
}

function DestinationHome({ onClients, onRoutes }: { onClients: () => void; onRoutes: () => void }) {
  const stops = useStops();
  const count = stops.saved.length;
  return (
    <View style={{ gap: pt(14) }}>
      <Stagger>
        <View>
          <Text style={T.largeTitle}>Para onde vamos?</Text>
          <Text style={T.subhead}>Escolha um cliente ou comece uma rota montada.</Text>
        </View>
        <View style={styles.tiles}>
          <Tile
            icon="person-crop"
            tint={IOS.blue}
            title="Cliente"
            sub="Traçar o caminho até ele"
            onPress={onClients}
          />
          <Tile
            icon="map"
            tint={IOS.green}
            title="Rotas"
            sub={
              count === 0
                ? 'Monte no celular'
                : count === 1
                  ? '1 rota montada'
                  : `${count} rotas montadas`
            }
            onPress={onRoutes}
          />
        </View>
      </Stagger>
    </View>
  );
}

/** Opção grande, como os botões das Live Activities: símbolo em círculo, título e detalhe. */
function Tile({
  icon,
  tint,
  title,
  sub,
  onPress,
}: {
  icon: 'person-crop' | 'map';
  tint: string;
  title: string;
  sub: string;
  onPress: () => void;
}) {
  return (
    <View style={{ flex: 1 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${sub}`}
        onPress={onPress}
        style={({ pressed }) => [styles.tile, pressed && { backgroundColor: '#2C2C2E' }]}
      >
        <View style={[styles.tileIcon, { backgroundColor: tint }]}>
          <Ionicons
            name={icon === 'person-crop' ? 'person' : 'map'}
            size={pt(24)}
            color="#FFFFFF"
          />
        </View>
        <Text style={[T.title3, { marginTop: pt(10) }]}>{title}</Text>
        <Text numberOfLines={1} style={T.subhead}>
          {sub}
        </Text>
      </Pressable>
    </View>
  );
}

/** Escolher um cliente: busca, regiões e a lista (Kyte logado: a lista vem do Kyte). */
function ClientPick({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const mapNav = useMapNav();
  const stops = useStops();
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const kyte = useKyteNames(query, true);
  const q = norm(query.trim());
  const sample = CLIENTS.filter(
    (x) =>
      (!region || x.region === region) &&
      (!q || norm(`${x.tradeName} ${x.name} ${x.address} ${x.district}`).includes(q)),
  );
  const pickKyte = (name: string) => {
    const known = findCustomer(name);
    if (known) {
      const address = customerAddress(known);
      if (!address) return setNotice(`${name} não tem endereço cadastrado no Kyte.`);
      stops.goNow({ name: known.name, address, phone: known.phone });
      return;
    }
    setNotice(`Buscando o endereço de ${name}…`);
    kyteAgent
      .openClient(name)
      .then(({ client }) => {
        if (!client?.address) return setNotice(`${name} não tem endereço cadastrado no Kyte.`);
        stops.goNow({ name: client.name || name, address: client.address, phone: client.phone });
      })
      .catch((e: Error) => setNotice(e.message));
  };
  const rows = kyte.names
    ? kyte.names.map((name) => ({
        key: name,
        title: name,
        sub: 'Cliente do Kyte',
        go: () => pickKyte(name),
      }))
    : sample.map((x) => ({
        key: x.id,
        title: x.tradeName,
        sub: `${x.address} · ${x.district.split(' · ')[0]}`,
        go: () => mapNav({ rota: 'cliente', id: x.id }),
      }));
  return (
    <View style={{ gap: pt(12), maxHeight: CONTENT_MAX }}>
      <Stagger>
        <IslandHeader
          title="Clientes"
          onBack={onBack}
          right={
            <Capsule
              label="Ver mais"
              icon="open-outline"
              tint={IOS.fill}
              color={IOS.blue}
              height={pt(36)}
              accessibilityLabel="Ver mais clientes no Kyte"
              onPress={() => router.replace({ pathname: '/kyte', params: { secao: 'clientes' } })}
            />
          }
        />
        <View style={styles.search}>
          <Ionicons name="search" size={pt(17)} color={IOS.secondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar"
            placeholderTextColor={IOS.secondary}
            autoCorrect={false}
            style={styles.input}
          />
        </View>
        {!kyte.names && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0 }}
            contentContainerStyle={{ gap: pt(8) }}
          >
            {FILTERS.map((r) => (
              <Capsule
                key={r}
                label={r}
                height={pt(34)}
                tint={region === r ? IOS.blue : IOS.fill}
                onPress={() => setRegion(region === r ? null : r)}
              />
            ))}
          </ScrollView>
        )}
        {notice && <Text style={T.footnote}>{notice}</Text>}
        <ScrollView
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          style={{ flexShrink: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <Group>
            {rows.map((r, i) => (
              <ListRow
                key={r.key}
                first={i === 0}
                title={r.title}
                subtitle={r.sub}
                leading={<RowIcon icon="storefront" tint={IOS.blue} />}
                accessory={<Ionicons name="navigate" size={pt(20)} color={IOS.blue} />}
                onPress={r.go}
              />
            ))}
          </Group>
          {kyte.names?.length === 0 && (
            <Text style={[T.footnote, { padding: pt(8) }]}>
              {kyte.loading ? 'Carregando os clientes do Kyte…' : 'Nenhum cliente encontrado.'}
            </Text>
          )}
        </ScrollView>
      </Stagger>
    </View>
  );
}

/** Rotas montadas no celular e "Começar rota?" (fila reordenável pela alça). */
function RoutePick({ onBack, onStart }: { onBack: () => void; onStart: () => void }) {
  const stops = useStops();
  const [pick, setPick] = useState<string | null>(null);
  const route = pick ? stops.saved.find((r) => r.id === pick) : undefined;
  const name = (id: string) => stops.find(id)?.tradeName ?? '';
  // Escolher uma rota passa para os clientes dela com a mesma troca das outras telas da ilha
  // (a lista sai para a esquerda, os clientes entram da direita, escalonados) e a ilha muda
  // de altura junto (rodada 3).
  return (
    <Swap id={route ? route.id : 'list'} dir={route ? 1 : -1}>
      {route ? (
        <StartRoute
          route={route}
          onBack={() => setPick(null)}
          onGo={(order) => {
            setPick(null);
            stops.startSaved(route.id, { order, go: true });
            onStart();
          }}
        />
      ) : (
        <RouteList onBack={onBack} onPick={setPick} name={name} />
      )}
    </Swap>
  );
}

function RouteList({
  onBack,
  onPick,
  name,
}: {
  onBack: () => void;
  onPick: (id: string) => void;
  name: (id: string) => string;
}) {
  const stops = useStops();
  return (
    <View style={{ gap: pt(12), maxHeight: CONTENT_MAX }}>
      <Stagger>
        <IslandHeader title="Rotas montadas" onBack={onBack} />
        {stops.saved.length === 0 ? (
          <Text style={T.subhead}>
            Monte uma rota no GoClient do celular e ela aparece aqui para começar.
          </Text>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            style={{ flexShrink: 1 }}
          >
            <Group>
              {stops.saved.map((r, i) => {
                const count = r.ids.length + r.stops.length;
                const first = r.ids[0] ? name(r.ids[0]) : (r.stops[0]?.name ?? '');
                return (
                  <ListRow
                    key={r.id}
                    first={i === 0}
                    title={r.name}
                    subtitle={`${count === 1 ? '1 parada' : `${count} paradas`} · ${r.when}${first ? ` · ${first}` : ''}`}
                    leading={<RowIcon icon="trail-sign" tint={IOS.green} />}
                    onPress={() => onPick(r.id)}
                  />
                );
              })}
            </Group>
          </ScrollView>
        )}
        <View style={styles.note}>
          <Ionicons name="phone-portrait-outline" size={pt(15)} color={IOS.secondary} />
          <Text style={T.footnote}>Para montar ou mudar uma rota, use o GoClient no celular.</Text>
        </View>
      </Stagger>
    </View>
  );
}

function StartRoute({
  route,
  onBack,
  onGo,
}: {
  route: SavedRoute;
  onBack: () => void;
  onGo: (order: string[]) => void;
}) {
  const stops = useStops();
  // Regra 3: na multimídia a fila muda de ordem, mas não ganha nem perde paradas.
  const canReorder = can(
    { role: 'seller', platform: 'automotive', channel: 'manual' },
    'route',
    'reorder',
  ).allowed;
  const all = savedRouteIds(route)
    .map((id) => stops.find(id))
    .filter((x): x is MockClient => x !== null);
  const [ids, setIds] = useState(() => all.map((x) => x.id));
  const [dragging, setDragging] = useState(false);
  const queue = ids.map((id) => all.find((x) => x.id === id)).filter((x): x is MockClient => !!x);
  const count = queue.length === 1 ? '1 parada' : `${queue.length} paradas`;
  return (
    <View style={{ gap: pt(12), maxHeight: CONTENT_MAX }}>
      <Stagger>
        <IslandHeader
          title="Começar rota?"
          subtitle={`${route.name} · ${count}`}
          onBack={onBack}
          right={
            <Capsule
              label="Ir"
              icon="navigate"
              tint={IOS.blue}
              height={pt(40)}
              accessibilityLabel={`Ir: começar ${route.name}`}
              onPress={() => onGo(ids)}
            />
          }
        />
        <SheetLock.Provider value={setDragging}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            style={{ flexShrink: 1 }}
            scrollEnabled={!dragging}
          >
            <RouteQueue
              car
              clients={queue}
              radius={INNER_R}
              background={IOS.group}
              onReorder={canReorder ? setIds : undefined}
              onPick={() => {}}
            />
          </ScrollView>
        </SheetLock.Provider>
        {canReorder && queue.length > 1 && (
          <View style={styles.note}>
            <Ionicons name="reorder-three" size={pt(17)} color={IOS.secondary} />
            <Text style={T.footnote}>Arraste pela alça para mudar a ordem.</Text>
          </View>
        )}
      </Stagger>
    </View>
  );
}

/* ---------------- Cliente do destino ---------------- */

export interface ClientIslandProps {
  client: MockClient;
  /** "Parada 1 de 5": só no título da Lista. */
  stopLabel?: string;
  /** Só o tempo que falta para chegar ("6 min"), ou "Você chegou". */
  status: string;
  /** 0 a 1: quanto do caminho até o cliente já foi feito. */
  progress: number;
  navigating: boolean;
  queue: MockClient[];
  current: number;
  onPick: (index: number) => void;
  onReorder?: (ids: string[]) => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onClose: () => void;
}

export function ClientIsland(p: ClientIslandProps) {
  const [view, setView] = useState<'card' | 'situation' | 'list'>('card');
  return (
    <Swap id={view} dir={view === 'card' ? -1 : 1}>
      {view === 'situation' ? (
        <SituationView client={p.client} onBack={() => setView('card')} />
      ) : view === 'list' ? (
        <QueueView {...p} onBack={() => setView('card')} />
      ) : (
        <ClientCardView
          {...p}
          onSituation={() => setView('situation')}
          onList={() => setView('list')}
        />
      )}
    </Swap>
  );
}

/**
 * Cartão do cliente (rodadas 3 e 4, 02/12/2026): em cima o cliente (foto, nome, endereço), o
 * tempo que falta para chegar e o fechar no canto, como as folhas do iOS; no meio a linha de
 * progresso centralizada entre as setas de cliente anterior e próximo; embaixo as ações
 * (Situação, WhatsApp, Lista). A seta só existe quando há um cliente
 * para aquele lado: no primeiro da rota não há "anterior" e no último não há "próximo".
 */
function ClientCardView({
  client,
  status,
  progress,
  navigating,
  queue,
  onNext,
  onPrevious,
  onClose,
  onSituation,
  onList,
}: ClientIslandProps & { onSituation: () => void; onList: () => void }) {
  const place = isPlace(client.id);
  const name = client.tradeName || client.name;
  const address = [client.address, client.district.split(' · ')[0]].filter(Boolean).join(' · ');
  const inRoute = queue.length > 1;
  return (
    <View style={{ gap: pt(16) }}>
      <Stagger>
        <View style={styles.who}>
          <Face name={name} size={pt(52)} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={T.title3}>
              {name}
            </Text>
            <Text numberOfLines={1} style={T.subhead}>
              {address}
            </Text>
          </View>
          {/* Tempo para chegar ao lado do nome (rodada 4): a linha de progresso fica no meio. */}
          <Text numberOfLines={1} style={[T.title2, styles.etaText]}>
            {status}
          </Text>
          <Round icon="close" label="Encerrar este destino" onPress={onClose} />
        </View>
        <View style={styles.eta}>
          {inRoute && (
            <StepButton dir="back" onPress={onPrevious} label="Cliente anterior da rota" />
          )}
          <View style={{ flex: 1 }}>
            <Progress value={progress} navigating={navigating} />
          </View>
          {inRoute && <StepButton dir="forward" onPress={onNext} label="Próximo cliente da rota" />}
        </View>
        {(!place || inRoute) && (
          <View style={styles.buttons}>
            {!place && (
              <Capsule
                label="Situação"
                icon="wallet"
                onPress={onSituation}
                style={{ flex: 1 }}
                accessibilityLabel="Situação: quanto deve e as parcelas"
              />
            )}
            {!place && client.phone ? (
              <Capsule
                label="WhatsApp"
                leading={<WhatsAppLogo size={pt(22)} />}
                onPress={() => openWhatsApp(client.phone)}
                style={{ flex: 1 }}
              />
            ) : null}
            {inRoute && (
              <Capsule
                label="Lista"
                icon="list"
                onPress={onList}
                style={{ flex: 1 }}
                accessibilityLabel="Ver lista da rota"
              />
            )}
          </View>
        )}
      </Stagger>
    </View>
  );
}

/**
 * Seta de cliente anterior/próximo, do tamanho das cápsulas. Sem cliente para aquele lado,
 * fica só o espaço dela (as cápsulas não pulam de lugar ao passar de cliente).
 */
function StepButton({
  dir,
  onPress,
  label,
}: {
  dir: 'back' | 'forward';
  onPress?: () => void;
  label: string;
}) {
  if (!onPress) return <View style={styles.step} />;
  return (
    <Round
      icon={dir === 'back' ? 'chevron-back' : 'chevron-forward'}
      label={label}
      onPress={onPress}
      size={pt(44)}
      iconSize={pt(22)}
    />
  );
}

/**
 * Linha de progresso até o cliente (referência do usuário, em azul): ponto de saída, o carro
 * andando sobre a linha preenchida e o cliente no fim.
 */
const NODE = pt(38);
const TRACK = pt(14);
function Progress({ value, navigating }: { value: number; navigating: boolean }) {
  const [w, setW] = useState(0);
  const v = Math.max(0, Math.min(1, value));
  // O carro anda entre o centro do primeiro ponto e o centro do último.
  const span = Math.max(0, w - NODE);
  const x = span * v;
  return (
    <View
      style={styles.progress}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      accessibilityLabel={`${Math.round(v * 100)}% do caminho até o cliente`}
    >
      <View style={[styles.track, { backgroundColor: IOS.blueSoft }]} />
      <View style={[styles.track, { width: x + NODE / 2, backgroundColor: IOS.blue }]} />
      <View style={[styles.node, { left: 0, backgroundColor: IOS.blue }]}>
        <Ionicons name="location" size={pt(18)} color="#FFFFFF" />
      </View>
      <View style={[styles.node, { right: 0, backgroundColor: v >= 1 ? IOS.blue : '#173A63' }]}>
        <Ionicons name="storefront" size={pt(17)} color={v >= 1 ? '#FFFFFF' : '#7DB5FF'} />
      </View>
      {navigating && v > 0 && v < 1 && w > 0 && (
        <View style={[styles.node, { left: x, backgroundColor: IOS.blue }]}>
          <Ionicons name="car-sport" size={pt(18)} color="#FFFFFF" />
        </View>
      )}
    </View>
  );
}

/** Lista da rota: tocar vai para a parada; a alça muda a ordem (Regra 3). */
function QueueView({
  queue,
  current,
  onPick,
  onReorder,
  onBack,
  stopLabel,
}: ClientIslandProps & { onBack: () => void }) {
  const [dragging, setDragging] = useState(false);
  return (
    <View style={{ gap: pt(12), maxHeight: CONTENT_MAX }}>
      <Stagger>
        <IslandHeader title="Rota de hoje" subtitle={stopLabel} onBack={onBack} />
        <SheetLock.Provider value={setDragging}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            style={{ flexShrink: 1 }}
            scrollEnabled={!dragging}
          >
            <RouteQueue
              car
              clients={queue}
              currentId={queue[current]?.id}
              radius={INNER_R}
              background={IOS.group}
              onReorder={onReorder}
              onPick={(id) => {
                onPick(
                  Math.max(
                    0,
                    queue.findIndex((x) => x.id === id),
                  ),
                );
                onBack();
              }}
            />
          </ScrollView>
        </SheetLock.Provider>
        {onReorder && queue.length > 1 && (
          <View style={styles.note}>
            <Ionicons name="reorder-three" size={pt(17)} color={IOS.secondary} />
            <Text style={T.footnote}>Arraste pela alça para mudar a ordem.</Text>
          </View>
        )}
      </Stagger>
    </View>
  );
}

/** Situação: quanto deve (número grande) e as vendas em aberto com a observação inteira. */
function SituationView({ client, onBack }: { client: MockClient; onBack: () => void }) {
  const { situation, loading, error, openInKyte } = useCustomerSituation(client);
  if (loading)
    return (
      <View style={{ gap: pt(12) }}>
        <IslandHeader title="Situação" onBack={onBack} />
        <View style={styles.loading}>
          <ActivityIndicator color={IOS.secondary} />
          <Text style={T.subhead}>Lendo a conta do cliente no Kyte…</Text>
        </View>
      </View>
    );
  const { owesCents, creditCents, estimated, open, notes } = situation;
  const owes = owesCents > 0;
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
    <View style={{ gap: pt(12), maxHeight: CONTENT_MAX }}>
      <Stagger>
        <IslandHeader title="Situação" subtitle={client.tradeName || client.name} onBack={onBack} />
        <ScrollView
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          style={{ flexShrink: 1 }}
          contentContainerStyle={{ gap: pt(12) }}
        >
          <View style={styles.summary}>
            <Text style={T.footnoteStrong}>
              {owes ? 'DEVE' : creditCents > 0 ? 'TEM CRÉDITO DE' : 'EM DIA'}
            </Text>
            {owes || creditCents > 0 ? (
              <Text style={[T.largeTitle, { color: owes ? IOS.red : IOS.green }]}>
                {money(owes ? owesCents : creditCents)}
              </Text>
            ) : (
              <View style={styles.ok}>
                <Ionicons name="checkmark-circle" size={pt(28)} color={IOS.green} />
                <Text style={T.largeTitle}>Sem dívidas</Text>
              </View>
            )}
            <Text style={T.subhead}>
              {estimated ? `${caption} · calculado pelas vendas fiado` : caption}
            </Text>
          </View>
          {open.length > 0 && (
            <SaleGroup title="Por que deve" items={open} onOpen={(o) => openInKyte(o.sale)} />
          )}
          {owes && open.length === 0 && (
            <Text style={T.footnote}>
              {error ?? 'O Kyte não mostrou vendas fiado deste cliente.'}
            </Text>
          )}
          {notes.length > 0 && (
            <SaleGroup
              title="Outras vendas com observação"
              items={notes}
              onOpen={(o) => openInKyte(o.sale)}
            />
          )}
        </ScrollView>
      </Stagger>
    </View>
  );
}

function SaleGroup({
  title,
  items,
  onOpen,
}: {
  title: string;
  items: OpenSale[];
  onOpen: (o: OpenSale) => void;
}) {
  return (
    <View style={{ gap: pt(6) }}>
      <Text style={[T.footnoteStrong, { paddingHorizontal: pt(14) }]}>{title.toUpperCase()}</Text>
      <Group>
        {items.map((o, i) => {
          const { sale, openCents, note, installments } = o;
          const totalCents = Math.round((sale.total ?? 0) * 100);
          const partial = openCents > 0 && openCents < totalCents;
          const items = itemsLine(sale.items);
          const head = [
            sale.date != null ? comandaDate(sale.date) : 'Venda',
            sale.number ? `#${sale.number}` : '',
            sale.payment,
          ]
            .filter(Boolean)
            .join(' · ');
          const body = [
            items,
            note
              ? `${installments ? `Observação · ${installments}x: ` : 'Observação: '}${note}`
              : '',
          ]
            .filter(Boolean)
            .join('\n');
          return (
            <ListRow
              key={sale.id || sale.number}
              first={i === 0}
              title={head}
              subtitle={body || undefined}
              onPress={() => onOpen(o)}
              accessory={
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={T.headline}>{money(openCents > 0 ? openCents : totalCents)}</Text>
                  {partial ? <Text style={T.footnote}>falta, de {money(totalCents)}</Text> : null}
                </View>
              }
            />
          );
        })}
      </Group>
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: pt(10) },
  tile: {
    backgroundColor: IOS.group,
    borderRadius: INNER_R,
    padding: pt(14),
  },
  tileIcon: {
    width: pt(44),
    height: pt(44),
    borderRadius: pt(22),
    alignItems: 'center',
    justifyContent: 'center',
  },
  search: {
    height: pt(40),
    borderRadius: pt(20),
    backgroundColor: IOS.group,
    flexDirection: 'row',
    alignItems: 'center',
    gap: pt(8),
    paddingHorizontal: pt(14),
  },
  input: {
    flex: 1,
    padding: 0,
    color: IOS.label,
    fontSize: pt(17),
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  note: { flexDirection: 'row', alignItems: 'center', gap: pt(6), paddingHorizontal: pt(4) },
  eta: { flexDirection: 'row', alignItems: 'center', gap: pt(14) },
  etaText: { color: IOS.blue, fontVariant: ['tabular-nums'], marginRight: pt(4) },
  step: { width: pt(44), height: pt(44) },
  progress: { height: NODE, justifyContent: 'center' },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: TRACK,
    borderRadius: TRACK / 2,
  },
  node: {
    position: 'absolute',
    top: 0,
    width: NODE,
    height: NODE,
    borderRadius: NODE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: pt(12) },
  buttons: { flexDirection: 'row', gap: pt(10) },
  loading: { alignItems: 'center', gap: pt(10), paddingVertical: pt(24) },
  summary: {
    backgroundColor: IOS.group,
    borderRadius: INNER_R,
    padding: pt(14),
    gap: pt(2),
  },
  ok: { flexDirection: 'row', alignItems: 'center', gap: pt(8) },
});
