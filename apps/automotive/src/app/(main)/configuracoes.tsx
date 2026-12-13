import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Platform,
  type ScrollView as RNScrollView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { signOut, useSession } from '../../auth/session';
import { useOfflineModel } from '../../havena/offline-model';
import { describeModel, modelFraction } from '../../havena/offline-model-rules';
import { useOfflineVoice } from '../../havena/offline-voice';
import { useWakeEnabled } from '../../havena/settings';
import { usePhone, useTabBarSpace } from '../../layout/form-factor';
import { OfflineMapSection } from '../../map/offline/settings-section';
import { LevelBar } from '../../settings/level-bar';
import {
  AccountAvatar,
  PAGE_TITLE,
  type SettingsPage,
  SettingsPageView,
  useAccountName,
  useKyteConnected,
  useKyteLogout,
} from '../../settings/pages';
import {
  forceOfflinePref,
  useNavVoiceLevel,
  usePref,
  voiceRepliesPref,
} from '../../settings/prefs';
import { useTabLabels } from '../../shell/tab-labels';
import { layout, spacing, type ThemePreference, useColors, useTheme } from '../../theme';
import { useEdgeFade } from '../../ui/edge-fade';
import { Appear, Swap } from '../../ui/motion';
import {
  AppIcon,
  Group,
  Icon,
  PageHeader,
  ProgressBar,
  Row,
  SectionHeader,
  Segmented,
  Switch,
  Text,
  Touchable,
} from '../../ui/primitives';
import { WhatsAppLogo } from '../../whatsapp/brand';
import { simulateIncomingSoon, waBannerPref } from '../../whatsapp/notify';

/**
 * Ajustes no estilo do iOS. Desde 01/12/2026 toda linha faz algo de verdade (pedido do
 * usuário): Conta (Kyte, WhatsApp, impressora), tema, Lucas (ativação, voz, IA offline),
 * navegação com voz, mapa sem internet, modo offline, Permissões, Sobre e sair. Conta,
 * Permissões e Sobre abrem como subpágina (ver settings/pages.tsx), com "‹ Ajustes" e o voltar
 * do Android. O que não tinha função (Idioma: o app só tem português) saiu.
 */
export default function SettingsScreen() {
  const [page, setPage] = useState<SettingsPage | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const open = useCallback((p: SettingsPage | null) => {
    setPage(p);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, []);
  // Voltar do Android numa subpágina: volta para a lista.
  useEffect(() => {
    if (!page) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      open(null);
      return true;
    });
    return () => sub.remove();
  }, [page, open]);
  const fade = useEdgeFade();
  const phone = usePhone();
  const tabSpace = useTabBarSpace();
  return (
    <View style={[styles.page, !phone && styles.pageCar]}>
      {/* Multimídia: o título fica na faixa de cima, ao lado da ilha (tela cheia, 02/12). */}
      <View style={!phone && styles.headerCar}>
        {page ? (
          <SubHeader title={PAGE_TITLE[page]} onBack={() => open(null)} />
        ) : (
          <PageHeader title="Ajustes" subtitle="Conta, preferências e integrações" />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <ScrollView
          showsHorizontalScrollIndicator={false}
          ref={scroll}
          {...fade.scrollProps}
          showsVerticalScrollIndicator={false}
          // Celular: a página vai até o rodapé, por trás da barra de abas; a última linha
          // para acima dela.
          contentContainerStyle={[styles.scroll, { paddingBottom: tabSpace + spacing[6] }]}
        >
          <Swap id={page ?? 'lista'} dir={page ? 1 : -1}>
            {page ? (
              <SettingsPageView page={page} />
            ) : (
              <SettingsList
                open={open}
                toEnd={() => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60)}
              />
            )}
          </Swap>
        </ScrollView>
        {fade.edges}
      </View>
    </View>
  );
}

/** Cabeçalho da subpágina: "‹ Ajustes" (volta) e o título grande. */
function SubHeader({ title, onBack }: { title: string; onBack: () => void }) {
  const c = useColors();
  const phone = usePhone();
  return (
    <View style={phone ? { gap: 4 } : styles.subCar}>
      <Touchable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Voltar para Ajustes"
        hitSlop={16}
        style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 2 }}
      >
        <Icon name="chevron-back" size={phone ? 30 : 40} color={c.accent} />
        <Text variant="body" color={c.accent} style={phone ? undefined : { fontSize: 30 }}>
          Ajustes
        </Text>
      </Touchable>
      <Text variant="largeTitle">{title}</Text>
    </View>
  );
}

function SettingsList({ open, toEnd }: { open: (p: SettingsPage) => void; toEnd: () => void }) {
  const c = useColors();
  const { preference, setPreference } = useTheme();
  const router = useRouter();
  const [wakeWord, setWakeWord] = useWakeEnabled();
  const offlineVoice = useOfflineVoice();
  const model = useOfflineModel();
  const ms = model.state.status;
  const busy = ms === 'downloading' || ms === 'verifying';
  const [voiceReplies, setVoiceReplies] = usePref(voiceRepliesPref);
  const [navLevel, setNavLevel] = useNavVoiceLevel();
  const [offline, setOffline] = usePref(forceOfflinePref);
  const [waBanner, setWaBanner] = usePref(waBannerPref);
  const [confirmExit, setConfirmExit] = useState(false);
  const account = useAccountName();
  const session = useSession();
  const kyte = useKyteConnected();
  const logoutKyte = useKyteLogout();
  const phone = usePhone();
  const [tabLabels, setTabLabels] = useTabLabels();
  // Multimídia: ícones, linhas e recuos maiores (alvos de toque com o carro em movimento).
  const ic = phone ? 68 : 104;
  const inset = phone ? 128 : 184;

  const sections = [
    <Group key="perfil" inset={phone ? 148 : 212}>
      <Row
        leading={
          <AccountAvatar
            name={account.name}
            connected={account.connected}
            size={phone ? 96 : 140}
          />
        }
        title={account.name}
        subtitle={account.connected ? 'Kyte, WhatsApp e impressora' : 'Conectar Kyte e WhatsApp'}
        chevron
        onPress={() => open('conta')}
      />
    </Group>,

    <View key="aparencia">
      <SectionHeader title="Aparência" />
      <Group inset={inset}>
        <Row
          leading={<AppIcon icon="contrast" color="#0A84FF" size={ic} />}
          title="Tema"
          subtitle={preference === 'auto' && !phone ? 'Escuro das 17h às 6h' : undefined}
          trailing={
            <Segmented<ThemePreference>
              value={preference}
              onChange={setPreference}
              segmentWidth={phone ? 118 : 240}
              options={[
                { value: 'light', label: 'Claro' },
                { value: 'dark', label: 'Escuro' },
                { value: 'auto', label: 'Automático' },
              ]}
            />
          }
        />
        {phone && (
          <Row
            leading={<AppIcon icon="text" color="#8E8E93" size={ic} />}
            title="Nomes das abas"
            subtitle="Embaixo dos ícones do menu"
            trailing={<Switch value={tabLabels} onChange={setTabLabels} />}
          />
        )}
      </Group>
    </View>,

    <View key="lucas">
      <SectionHeader title="Lucas" />
      <Group inset={inset}>
        <Row
          leading={<AppIcon icon="mic" color="#FF375F" size={ic} />}
          title='Ativar com "Olá, Lucas"'
          subtitle='Também: "bom dia", "oh IA" e "olá, inteligência artificial"'
          trailing={<Switch value={wakeWord} onChange={setWakeWord} />}
        />
        <Row
          leading={<AppIcon icon="volume-high" color="#FF9F0A" size={ic} />}
          title="Respostas por voz"
          subtitle={voiceReplies ? undefined : 'Desligado: o Lucas responde só por escrito'}
          trailing={<Switch value={voiceReplies} onChange={setVoiceReplies} />}
        />
        <Row
          leading={<AppIcon icon="cloud-offline" color="#64D2FF" glyph="#003A55" size={ic} />}
          title="Lucas sem internet"
          subtitle={describeModel(model.state)}
          value={
            ms === 'missing'
              ? 'Baixar IA offline'
              : ms === 'downloading'
                ? 'Pausar'
                : ms === 'paused'
                  ? 'Continuar'
                  : ms === 'error'
                    ? 'Tentar de novo'
                    : undefined
          }
          onPress={
            ms === 'downloading'
              ? model.pause
              : ms === 'missing' || ms === 'paused' || ms === 'error'
                ? () => void model.download()
                : undefined
          }
          footer={
            busy || ms === 'paused' ? <ProgressBar value={modelFraction(model.state)} /> : undefined
          }
        />
        {ms !== 'unsupported' && ms !== 'ready' && (
          <Row
            title="Baixar sozinho no Wi‑Fi"
            subtitle="Começa assim que a multimídia pegar um Wi‑Fi"
            trailing={<Switch value={model.auto} onChange={model.setAuto} />}
          />
        )}
        {offlineVoice.state === 'missing' && (
          <Row
            title="Voz sem internet"
            subtitle="Pacote de voz do Google para entender sem internet"
            value="Baixar"
            onPress={() => void offlineVoice.download()}
          />
        )}
      </Group>
    </View>,

    <View key="notificacoes">
      <SectionHeader title="Notificações" />
      <Group inset={inset}>
        <Row
          leading={<WhatsAppLogo size={ic} />}
          title="Mensagens do WhatsApp"
          subtitle={
            waBanner ? 'Aviso no alto da tela com foto, nome e mensagem' : 'Só a bolinha no menu'
          }
          trailing={<Switch value={waBanner} onChange={setWaBanner} />}
        />
        {/* Preview: não há WhatsApp de verdade, então uma mensagem de exemplo "chega". */}
        {Platform.OS === 'web' && waBanner && (
          <Row
            title="Simular mensagem recebida"
            subtitle="Chega em 3 segundos: dá tempo de ir para o Mapa"
            value="Simular"
            onPress={simulateIncomingSoon}
          />
        )}
      </Group>
    </View>,

    ...(phone
      ? [
          <View key="carro">
            <SectionHeader title="Carro" />
            <Group inset={inset}>
              <Row
                leading={<AppIcon icon="qr-code" color="#5E5CE6" size={ic} />}
                title="Conectar a multimídia"
                subtitle="Ler o código QR da tela do carro"
                chevron
                onPress={() => open('multimidia')}
              />
            </Group>
          </View>,
        ]
      : []),

    <View key="navegacao">
      <SectionHeader title="Navegação" />
      <Group inset={inset}>
        <Row
          leading={<AppIcon icon="navigate" color="#30D158" size={ic} />}
          title="Avisos da navegação"
          subtitle="Do desligado ao completo (curvas, retornos, rotatórias)"
        />
        <LevelBar value={navLevel} onChange={setNavLevel} />
      </Group>
    </View>,

    <OfflineMapSection key="mapa-offline" ic={ic} inset={inset} />,

    <View key="dados">
      <SectionHeader title="Dados e privacidade" />
      <Group inset={inset}>
        <Row
          leading={<AppIcon icon="cloud-offline" color="#64D2FF" glyph="#003A55" size={ic} />}
          title="Modo offline"
          subtitle="Só o que está no aparelho"
          trailing={<Switch value={offline} onChange={setOffline} />}
        />
        <Row
          leading={<AppIcon icon="hand-left" color="#0A84FF" size={ic} />}
          title="Permissões"
          subtitle="Mapa, Lucas e impressora"
          chevron
          onPress={() => open('permissoes')}
        />
        <Row
          leading={<AppIcon icon="information-circle" color="#8E8E93" size={ic} />}
          title="Sobre"
          value={`Versão ${Constants.expoConfig?.version ?? '0.1.0'}`}
          chevron
          onPress={() => open('sobre')}
        />
      </Group>
    </View>,

    <Group key="sair">
      {confirmExit ? (
        <Row
          title="Sair da conta?"
          subtitle={`${session.email}${kyte ? ' · sai também do Kyte' : ''}`}
        />
      ) : (
        <Row
          title="Sair da conta"
          titleColor={c.danger}
          onPress={() => {
            setConfirmExit(true);
            toEnd();
          }}
        />
      )}
      {confirmExit && (
        <Row
          title="Sair"
          titleColor={c.danger}
          onPress={() => {
            setConfirmExit(false);
            if (kyte) void logoutKyte();
            signOut();
            router.replace('/');
          }}
        />
      )}
      {confirmExit && (
        <Row title="Cancelar" titleColor={c.accent} onPress={() => setConfirmExit(false)} />
      )}
    </Group>,
  ];

  return (
    <View style={styles.content}>
      {sections.map((s, i) => (
        <Appear key={s.key} delay={i * 50} distance={12}>
          {s}
        </Appear>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 48, paddingTop: 36, gap: spacing[5] },
  pageCar: { paddingTop: 0, gap: spacing[2] },
  headerCar: {
    height: layout.headerHeight,
    justifyContent: 'center',
    maxWidth: (layout.width - layout.islandMaxW) / 2 - 48,
  },
  subCar: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  scroll: { paddingBottom: spacing[12] },
  content: { gap: spacing[8] },
});
