import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { HavenaPanel } from '../havena/panel';
import { kyteLogged, noteKyteLogged, onKyteSession, reloadKyteAgent } from '../kyte/agent';
import { AGENT_HELPERS, JOBS } from '../kyte/agent-page';
import type { KyteMessage } from '../kyte/bridge';
import { KyteConnect } from '../kyte/connect';
import { ClientDetail, ClientsScreen } from '../kyte/screens/clients';
import { NewClient, NewProduct } from '../kyte/screens/create';
import { DiagnosticScreen } from '../kyte/screens/diagnostic';
import { HistoryScreen } from '../kyte/screens/history';
import { HomeScreen } from '../kyte/screens/home';
import {
  type Detail,
  type KyteNav,
  KyteNavContext,
  SECTIONS,
  type Section,
  useKyteNav as useContextNav,
} from '../kyte/screens/nav';
import { ProductDetail, ProductsScreen } from '../kyte/screens/products';
import { Receipt, SaleDetail } from '../kyte/screens/sale';
import { SellFlow, type SellPlan } from '../kyte/sell/flow';
import { staleKyteData } from '../kyte/store';
import { Header, type IconName, KIcon, KY, Text, useKySize } from '../kyte/ui';
import { KyteWindow, type KyteWindowHandle } from '../kyte/window';
import { usePhone } from '../layout/form-factor';
import { usePrototype } from '../prototype/state';
import { openLucas } from '../shell/island';
import { useKeptParams } from '../shell/kept-context';
import { concentric, layout } from '../theme';
import { Appear, Presence } from '../ui/motion';
import { Touchable } from '../ui/primitives';

/**
 * Kyte no GoClient: telas próprias (Início, Produtos, Clientes, Histórico, venda e recibo)
 * com os dados lidos do Kyte por trás (kyte/store.ts). A página real do Kyte aparece só para
 * entrar na conta e para Vender (registrar venda), como combinado.
 * `?secao=clientes` (ou outra) abre direto numa seção; `?secao=diagnostico` abre o diagnóstico.
 */
export default function KyteScreen() {
  const phone = usePhone();
  // `cliente` e `venda`: vindos do Histórico do cartão de destino no Mapa ("Ver mais").
  // `t` muda a cada pedido, para o mesmo pedido funcionar de novo.
  const { secao, cliente, venda, t } = useKeptParams<{
    secao?: string;
    cliente?: string;
    venda?: string;
    t?: string;
  }>();
  const [historyQuery, setHistoryQuery] = useState('');
  const { kyteOpen, setKyteOpen, setOverlay, setCovered } = usePrototype();
  const [section, setSection] = useState<Section>('inicio');
  const [stack, setStack] = useState<Detail[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  // Menu ☰ aberto: cobre o menu do app (o dock some por baixo do menu e do fundo escuro).
  useEffect(() => {
    setCovered(menuOpen);
    return () => setCovered(false);
  }, [menuOpen, setCovered]);
  // Android: sabe se há login no Kyte (lembrado); se não houver, mostra a página de login.
  const [logged, setLogged] = useState(() => Platform.OS === 'web' || kyteLogged());
  const win = useRef<KyteWindowHandle>(null);
  // Venda montada no GoClient, esperando para ir ao carrinho do Kyte (página real).
  const [sell, setSell] = useState<SellPlan | null>(null);
  const [sellMsg, setSellMsg] = useState<string | null>(null);
  const filled = useRef(false);

  // A janela invisível descobriu que a conta saiu (sessão vencida, senha trocada…): mostra a
  // página de login do Kyte em vez das telas vazias com "Entre no Kyte".
  useEffect(
    () =>
      onKyteSession((on) => {
        if (!on && Platform.OS !== 'web') setLogged(false);
      }),
    [],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: `t` repete o mesmo pedido
  useEffect(() => {
    if (!secao) return;
    setKyteOpen(true);
    if (secao === 'diagnostico') setStack([{ type: 'diagnostico' }]);
    else if (SECTIONS.some((x) => x.key === secao)) {
      setSection(secao as Section);
      setStack(secao === 'historico' && venda ? [{ type: 'sale', id: venda }] : []);
      setHistoryQuery(secao === 'historico' ? (cliente ?? '') : '');
    }
  }, [secao, cliente, venda, t, setKyteOpen]);

  // Multimídia: o Lucas abre dentro da ilha dinâmica; celular: a nuvem por cima da tela.
  const havena = useCallback(
    () => (phone ? setOverlay(<HavenaPanel onClose={() => setOverlay(null)} />) : openLucas()),
    [setOverlay, phone],
  );

  const nav = useMemo<KyteNav>(
    () => ({
      section,
      go: (s) => {
        // Saindo do Kyte completo: o que a pessoa mudou lá aparece nas telas do GoClient.
        if (section === 'completo' && s !== 'completo') staleKyteData();
        setSell(null);
        setSection(s);
        setStack([]);
        setMenuOpen(false);
        setHistoryQuery('');
      },
      open: (d) => setStack((st) => [...st, d]),
      back: () => setStack((st) => st.slice(0, -1)),
      menu: () => setMenuOpen((m) => !m),
      havena,
    }),
    [section, havena],
  );

  // Multimídia: a página do Kyte vai até o topo; telas sem o cabeçalho do Kyte (apresentação,
  // login) começam abaixo da ilha.
  if (!kyteOpen)
    return (
      <View style={{ flex: 1, paddingTop: phone ? 0 : layout.headerHeight }}>
        <KyteConnect onOpen={() => setKyteOpen(true)} />
      </View>
    );

  const fill = () => {
    if (!sell || filled.current) return;
    filled.current = true;
    setSellMsg('Colocando os itens no carrinho do Kyte…');
    setTimeout(
      () =>
        win.current?.run(
          `${AGENT_HELPERS}\nwindow.__gcA.job(-1, async function(){ var A = window.__gcA; ${JOBS.fillSale(sell)} });`,
        ),
      1800,
    );
  };

  const onMessage = (
    m: KyteMessage | { type: 'job'; ok: boolean; data?: { missing?: string[] }; error?: string },
  ) => {
    if (m.type === 'job') {
      const miss = m.data?.missing ?? [];
      setSellMsg(
        !m.ok
          ? `Não consegui montar o carrinho (${m.error}). Adicione os itens aqui no Kyte.`
          : miss.length
            ? `Faltou pôr: ${miss.join(', ')}. Confira e conclua a venda.`
            : 'Itens e cliente no carrinho. Escolha o pagamento e conclua a venda.',
      );
      return;
    }
    if (m.type !== 'route') return;
    if (m.logged) fill();
    noteKyteLogged(m.logged);
    if (m.logged && !logged) {
      // Acabou de entrar: a janela invisível passa a usar o mesmo login.
      reloadKyteAgent();
      setLogged(true);
    } else if (!m.logged && logged && Platform.OS !== 'web') setLogged(false);
  };

  // Página real: login (sem conta), para concluir a venda montada aqui ou o Kyte completo.
  const full = logged && !sell && section === 'completo' && !stack.length;
  const web = !logged || !!sell || full;
  const top = stack[stack.length - 1];
  const key = web ? 'web' : top ? `${top.type}:${'id' in top ? top.id : ''}` : section;

  let body: ReactNode;
  if (web)
    body = (
      <View style={{ flex: 1, backgroundColor: KY.card }}>
        {!logged && !phone && <View style={{ height: layout.headerHeight }} />}
        {logged && full && <Header title="Kyte completo" onMenu={nav.menu} />}
        {logged && !full && (
          <Header
            title="Concluir venda"
            onBack={() => {
              setSell(null);
              setSellMsg(null);
              filled.current = false;
            }}
          />
        )}
        {sellMsg && (
          <View style={{ backgroundColor: '#E6FAF4', paddingHorizontal: 24, paddingVertical: 12 }}>
            <Text size={phone ? 18 : 24} weight="medium" color={KY.greenInk}>
              {sellMsg}
            </Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <KyteWindow
            ref={win}
            dark={false}
            phone={phone}
            minimal
            full={full}
            onMessage={(m) => onMessage(m as Parameters<typeof onMessage>[0])}
          />
        </View>
      </View>
    );
  else if (top?.type === 'client') body = <ClientDetail id={top.id} />;
  else if (top?.type === 'sale') body = <SaleDetail id={top.id} />;
  else if (top?.type === 'receipt') body = <Receipt id={top.id} />;
  else if (top?.type === 'diagnostico') body = <DiagnosticScreen />;
  else if (top?.type === 'newProduct') body = <NewProduct />;
  else if (top?.type === 'newClient') body = <NewClient />;
  else if (top?.type === 'product') body = <ProductDetail id={top.id} />;
  else if (section === 'vender')
    body = (
      <SellFlow
        onOpenKyte={(p) => {
          filled.current = false;
          setSellMsg(null);
          setSell(p);
        }}
      />
    );
  else if (section === 'produtos') body = <ProductsScreen />;
  else if (section === 'clientes') body = <ClientsScreen />;
  else if (section === 'historico')
    body = <HistoryScreen key={historyQuery} initialQuery={historyQuery} />;
  else body = <HomeScreen />;

  return (
    <KyteNavContext.Provider value={nav}>
      <View style={{ flex: 1, backgroundColor: KY.bg }}>
        <Appear key={key} distance={10} style={{ flex: 1 }}>
          {body}
        </Appear>
        {/* O menu entra e sai com fade (o fundo escurecido também). */}
        <Presence show={menuOpen && logged} distance={0} style={StyleSheet.absoluteFill}>
          <SectionMenu onClose={() => setMenuOpen(false)} />
        </Presence>
      </View>
    </KyteNavContext.Provider>
  );
}

/** Menu ☰ com bordas concêntricas: itens com o raio do menu menos o espaçamento. */
const MENU_R = 28;
const MENU_PAD = 10;

/** Menu ☰: as seções do Kyte no GoClient. */
function SectionMenu({ onClose }: { onClose: () => void }) {
  const s = useKySize();
  const nav = useContextNav();
  return (
    <View style={StyleSheet.absoluteFill}>
      <Touchable
        scaleTo={1}
        onPress={onClose}
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,.35)' }]}
      >
        <View />
      </Touchable>
      <Appear
        distance={12}
        style={{
          position: 'absolute',
          top: s.phone ? 96 : layout.headerHeight,
          left: s.pad,
          width: s.phone ? 420 : 520,
          backgroundColor: KY.card,
          borderRadius: MENU_R,
          padding: MENU_PAD,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 24,
          elevation: 12,
        }}
      >
        {SECTIONS.map((x) => {
          const on = nav.section === x.key;
          return (
            <Touchable
              key={x.key}
              onPress={() => nav.go(x.key)}
              scaleTo={0.98}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 20,
                paddingHorizontal: 26,
                height: s.phone ? 86 : 112,
                borderRadius: concentric(MENU_R, MENU_PAD),
                backgroundColor: on ? '#E6FAF4' : 'transparent',
              }}
            >
              <KIcon name={x.icon as IconName} size={s.icon} color={on ? KY.greenInk : KY.ink} />
              <Text
                size={s.row}
                weight={on ? 'semibold' : 'regular'}
                color={on ? KY.greenInk : KY.ink}
              >
                {x.label}
              </Text>
            </Touchable>
          );
        })}
      </Appear>
    </View>
  );
}
