import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, View } from 'react-native';
import { ScanPairing } from '../auth/scan-pairing';
import { BUILD_COMMIT, BUILD_NUMBER, MAPS_ENABLED } from '../integrations/env';
import {
  kyteAgent,
  kyteLogged,
  noteKyteLogged,
  onKyteSession,
  reloadKyteAgent,
} from '../kyte/agent';
import { usePrinter } from '../kyte/print/printer';
import { clearKyteData, PREVIEW, useKyteStore } from '../kyte/store';
import { usePhone } from '../layout/form-factor';
import { perfEntries } from '../perf';
import { IS_APP } from '../platform';
import { usePrototype } from '../prototype/state';
import { useColors } from '../theme';
import { KyteLogo } from '../ui/brand';
import { AppIcon, Avatar, Group, Icon, type IconName, Row, SectionHeader } from '../ui/primitives';
import { WhatsAppLogo } from '../whatsapp/brand';
import { whatsappLinked } from '../whatsapp/store';
import {
  askPermission,
  openAppSettings,
  type PermKind,
  type PermStatus,
  permissionStatus,
} from './permissions';

/** Subpáginas de Ajustes (abrem por cima da lista, com "‹ Ajustes" para voltar). */
export type SettingsPage = 'conta' | 'permissoes' | 'sobre' | 'multimidia';

export const PAGE_TITLE: Record<SettingsPage, string> = {
  conta: 'Conta',
  permissoes: 'Permissões',
  sobre: 'Sobre',
  multimidia: 'Conectar a multimídia',
};

const REPO = 'https://github.com/raulbarbosamachado2009-beep/GoClient';
const APK_URL = `${REPO}/releases/download/automotive-latest/GoClient-Automotive.apk`;

/** Tamanhos das linhas: maiores na multimídia (alvos de toque com o carro andando). */
export function useSettingsSizes() {
  const phone = usePhone();
  return { phone, ic: phone ? 68 : 104, inset: phone ? 128 : 184 };
}

/** Kyte conectado neste aparelho (no Preview, a janela de exemplo aberta). */
export function useKyteConnected(): boolean {
  const { kyteOpen } = usePrototype();
  const [logged, setLogged] = useState(kyteLogged());
  useEffect(() => onKyteSession(setLogged), []);
  return PREVIEW ? kyteOpen : logged || kyteOpen;
}

/** Sai da conta do Kyte (as janelas do app usam o mesmo login) e apaga os dados guardados. */
export function useKyteLogout() {
  const { setKyteOpen } = usePrototype();
  return useCallback(
    () =>
      kyteAgent
        .logout()
        .catch(() => {})
        .finally(() => {
          noteKyteLogged(false);
          clearKyteData();
          reloadKyteAgent();
          setKyteOpen(false);
        }),
    [setKyteOpen],
  );
}

/** Nome mostrado no topo dos Ajustes: o da loja no Kyte (nada inventado). */
export function useAccountName(): { name: string; connected: boolean } {
  const connected = useKyteConnected();
  const store = useKyteStore();
  return { name: (connected && store?.name) || 'Sua conta', connected };
}

export function SettingsPageView({ page }: { page: SettingsPage }) {
  if (page === 'conta') return <AccountPage />;
  if (page === 'permissoes') return <PermissionsPage />;
  if (page === 'multimidia') return <ScanPairing />;
  return <AboutPage />;
}

/* ---------------- Conta ---------------- */

/** Iniciais da loja; sem Kyte conectado, o ícone de pessoa (nada de iniciais inventadas). */
export function AccountAvatar({
  name,
  connected,
  size,
}: {
  name: string;
  connected: boolean;
  size: number;
}) {
  if (connected) return <Avatar name={name} size={size} />;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#A6ABB8',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name="person" size={size * 0.55} color="#FFFFFF" />
    </View>
  );
}

function AccountPage() {
  const c = useColors();
  const router = useRouter();
  const { phone, ic, inset } = useSettingsSizes();
  const { name, connected } = useAccountName();
  const logout = useKyteLogout();
  const printer = usePrinter();
  const wa = whatsappLinked() || PREVIEW;
  return (
    <View style={{ gap: 32 }}>
      <Group inset={phone ? 148 : 212}>
        <Row
          leading={<AccountAvatar name={name} connected={connected} size={phone ? 96 : 140} />}
          title={name}
          subtitle={connected ? 'Loja conectada pelo Kyte' : 'Entre no Kyte para ver sua loja'}
        />
      </Group>

      <View>
        <SectionHeader title="Kyte" />
        <Group inset={inset}>
          <Row
            leading={<KyteLogo size={ic} />}
            title={connected ? 'Abrir o Kyte' : 'Entrar no Kyte'}
            value={connected ? 'Conectado' : 'Desconectado'}
            chevron
            onPress={() => router.replace('/kyte')}
          />
          {connected && (
            <Row
              title="Diagnóstico do Kyte"
              subtitle="Confere a leitura de clientes, produtos e vendas"
              chevron
              onPress={() => router.replace('/kyte?secao=diagnostico')}
            />
          )}
          {connected && (
            <Row title="Sair do Kyte" titleColor={c.danger} onPress={() => void logout()} />
          )}
        </Group>
      </View>

      <View>
        <SectionHeader title="WhatsApp" />
        <Group inset={inset}>
          <Row
            leading={<WhatsAppLogo size={ic} />}
            title={wa ? 'Abrir o WhatsApp' : 'Conectar o WhatsApp'}
            subtitle={
              wa ? 'Número da equipe vinculado neste aparelho' : 'Leia o QR code com o celular'
            }
            value={wa ? 'Vinculado' : undefined}
            chevron
            onPress={() => router.replace('/whatsapp')}
          />
        </Group>
      </View>

      <View>
        <SectionHeader title="Impressora da comanda" />
        <Group inset={inset}>
          <Row
            leading={<AppIcon icon="print" color="#8E8E93" size={ic} />}
            title={printer ? printer.name : 'Nenhuma impressora'}
            subtitle={
              printer
                ? `Papel de ${printer.paper} mm · troque no recibo da venda`
                : 'Escolha no recibo da venda → Configurar recibos'
            }
            chevron
            onPress={() => router.replace('/kyte')}
          />
        </Group>
      </View>
    </View>
  );
}

/* ---------------- Permissões ---------------- */

const PERMS: { kind: PermKind; icon: IconName; color: string; title: string; why: string }[] = [
  {
    kind: 'location',
    icon: 'location',
    color: '#0A84FF',
    title: 'Localização',
    why: 'Mapa, rotas e o mapa sem internet em volta de você',
  },
  {
    kind: 'microphone',
    icon: 'mic',
    color: '#FF375F',
    title: 'Microfone',
    why: 'Conversar com o Lucas e gravar áudio no WhatsApp',
  },
  {
    kind: 'bluetooth',
    icon: 'bluetooth',
    color: '#5E5CE6',
    title: 'Dispositivos por perto',
    why: 'Imprimir a comanda na impressora Bluetooth',
  },
];

const STATUS_LABEL: Record<PermStatus, string> = {
  granted: 'Permitido',
  ask: 'Permitir',
  blocked: 'Abrir ajustes',
  unavailable: 'Só no app instalado',
};

function PermissionsPage() {
  const c = useColors();
  const { ic, inset } = useSettingsSizes();
  const [status, setStatus] = useState<Partial<Record<PermKind, PermStatus>>>({});
  const refresh = useCallback(() => {
    for (const p of PERMS)
      permissionStatus(p.kind).then((s) => setStatus((old) => ({ ...old, [p.kind]: s })));
  }, []);
  useEffect(() => {
    refresh();
    // Voltando dos ajustes do aparelho: lê de novo.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  return (
    <View style={{ gap: 32 }}>
      <Group inset={inset}>
        {PERMS.map((p) => {
          const s = status[p.kind];
          const tappable = s === 'ask' || s === 'blocked';
          return (
            <Row
              key={p.kind}
              leading={<AppIcon icon={p.icon} color={p.color} size={ic} />}
              title={p.title}
              subtitle={p.why}
              value={s ? STATUS_LABEL[s] : '…'}
              chevron={tappable}
              onPress={
                tappable
                  ? () =>
                      void askPermission(p.kind).then((n) =>
                        setStatus((old) => ({ ...old, [p.kind]: n })),
                      )
                  : undefined
              }
            />
          );
        })}
      </Group>
      {IS_APP && (
        <Group>
          <Row
            title="Abrir os ajustes do aparelho"
            subtitle="Para tirar uma permissão ou ver as outras"
            titleColor={c.accent}
            chevron
            onPress={openAppSettings}
          />
        </Group>
      )}
    </View>
  );
}

/* ---------------- Sobre ---------------- */

const fmtMs = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

function AboutPage() {
  const c = useColors();
  const version = Constants.expoConfig?.version ?? '0.1.0';
  const device =
    Platform.OS === 'android'
      ? `Android (API ${Platform.Version})`
      : Platform.OS === 'ios'
        ? `iPhone (iOS ${Platform.Version})`
        : Platform.OS === 'web'
          ? 'Preview no navegador'
          : Platform.OS;
  const last = new Map<string, number>();
  for (const e of perfEntries()) last.set(e.name, e.ms);

  return (
    <View style={{ gap: 32 }}>
      <Group inset={24}>
        <Row title="Versão" value={BUILD_NUMBER ? `${version} (${BUILD_NUMBER})` : version} />
        {!!BUILD_COMMIT && <Row title="Compilação" value={BUILD_COMMIT} />}
        <Row title="Aparelho" value={device} />
      </Group>

      {Platform.OS === 'android' && (
        <View>
          <SectionHeader title="Atualização" />
          <Group inset={24}>
            <Row
              title="Baixar a versão mais nova"
              subtitle="Baixa o APK mais recente; depois é só abrir e instalar"
              titleColor={c.accent}
              chevron
              onPress={() => void Linking.openURL(APK_URL).catch(() => {})}
            />
          </Group>
        </View>
      )}

      <View>
        <SectionHeader title="Serviços usados" />
        <Group inset={24}>
          <Row title="Desenho do mapa" value="OpenFreeMap" />
          <Row
            title="Rotas e endereços"
            value={MAPS_ENABLED ? 'OpenRouteService' : 'Demonstração'}
          />
          <Row title="Vendas e clientes" value="Kyte" />
          <Row title="Mensagens" value="WhatsApp" />
        </Group>
      </View>

      {last.size > 0 && (
        <View>
          <SectionHeader title="Tempo de resposta" />
          <Group inset={24}>
            {[...last].map(([name, ms]) => (
              <Row key={name} title={name} value={fmtMs(ms)} />
            ))}
          </Group>
        </View>
      )}
    </View>
  );
}
