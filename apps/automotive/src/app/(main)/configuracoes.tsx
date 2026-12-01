import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useOfflineModel } from '../../havena/offline-model';
import { describeModel, modelFraction } from '../../havena/offline-model-rules';
import { useOfflineVoice } from '../../havena/offline-voice';
import { useWakeEnabled } from '../../havena/settings';
import { MAPS_ENABLED } from '../../integrations/env';
import { kyteAgent, noteKyteLogged, reloadKyteAgent } from '../../kyte/agent';
import { clearKyteData } from '../../kyte/store';
import { usePhone } from '../../layout/form-factor';
import { OfflineMapSection } from '../../map/offline/settings-section';
import { perfEntries } from '../../perf';
import { usePrototype } from '../../prototype/state';
import { useTabLabels } from '../../shell/tab-labels';
import { spacing, type ThemePreference, useColors, useTheme } from '../../theme';
import { KyteLogo } from '../../ui/brand';
import { useEdgeFade } from '../../ui/edge-fade';
import { Appear } from '../../ui/motion';
import {
  AppIcon,
  Avatar,
  Group,
  PageHeader,
  ProgressBar,
  Row,
  SectionHeader,
  Segmented,
  Switch,
} from '../../ui/primitives';

/**
 * Ajustes no estilo do iOS: perfil, aparência (claro/escuro funcionando no protótipo),
 * idioma, Lucas, navegação, integrações, dados e sair.
 */
export default function SettingsScreen() {
  const c = useColors();
  const { preference, setPreference } = useTheme();
  const router = useRouter();
  const [wakeWord, setWakeWord] = useWakeEnabled();
  const offlineVoice = useOfflineVoice();
  const model = useOfflineModel();
  const ms = model.state.status;
  const busy = ms === 'downloading' || ms === 'verifying';
  const [voiceReplies, setVoiceReplies] = useState(true);
  const [offline, setOffline] = useState(true);
  const { kyteOpen, setKyteOpen } = usePrototype();
  const phone = usePhone();
  const [tabLabels, setTabLabels] = useTabLabels();
  // Multimídia: ícones, linhas e recuos maiores (alvos de toque com o carro em movimento).
  const ic = phone ? 68 : 104;
  const inset = phone ? 128 : 184;

  const sections = [
    <Group key="perfil" inset={phone ? 148 : 212}>
      <Row
        leading={<Avatar name="Raul Barbosa" size={phone ? 96 : 140} />}
        title="Raul Barbosa"
        subtitle="Perfil, conta e plano Pro"
        chevron
        onPress={() => {}}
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
        <Row
          leading={<AppIcon icon="language" color="#5856D6" size={ic} />}
          title="Idioma"
          value="Português (Brasil)"
          chevron
          onPress={() => {}}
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

    <View key="integracoes">
      <SectionHeader title="Navegação e integrações" />
      <Group inset={inset}>
        <Row
          leading={<AppIcon icon="map" color="#30D158" size={ic} />}
          title="Mapa"
          value={MAPS_ENABLED ? 'OpenStreetMap' : 'Demonstração (sem chave)'}
        />
        <Row
          leading={<AppIcon icon="navigate" color="#30D158" size={ic} />}
          title="Navegação com voz"
          value={MAPS_ENABLED ? 'No GoClient, por dentro dos bairros' : 'Demonstração'}
        />
        <Row
          leading={<KyteLogo size={ic} />}
          title="Kyte"
          value={kyteOpen ? 'Conectado' : 'Desconectado'}
          chevron
          onPress={() => router.replace('/kyte')}
        />
        {kyteOpen && (
          <Row
            title="Diagnóstico do Kyte"
            chevron
            onPress={() => router.replace('/kyte?secao=diagnostico')}
          />
        )}
        {kyteOpen && (
          <Row
            title="Sair do Kyte"
            titleColor={c.danger}
            onPress={() => {
              // Sai da conta do Kyte (as janelas do app usam o mesmo login).
              kyteAgent
                .logout()
                .catch(() => {})
                .finally(() => {
                  noteKyteLogged(false);
                  clearKyteData();
                  reloadKyteAgent();
                  setKyteOpen(false);
                });
            }}
          />
        )}
      </Group>
    </View>,

    <OfflineMapSection key="mapa-offline" ic={ic} inset={inset} />,

    ...speedSection(inset),

    <View key="dados">
      <SectionHeader title="Dados e privacidade" />
      <Group inset={inset}>
        <Row
          leading={<AppIcon icon="cloud-offline" color="#64D2FF" glyph="#003A55" size={ic} />}
          title="Modo offline"
          trailing={<Switch value={offline} onChange={setOffline} />}
        />
        <Row
          leading={<AppIcon icon="hand-left" color="#0A84FF" size={ic} />}
          title="Permissões"
          chevron
          onPress={() => {}}
        />
        <Row
          leading={<AppIcon icon="information-circle" color="#8E8E93" size={ic} />}
          title="Sobre"
          value="Versão 0.1.0"
          chevron
          onPress={() => {}}
        />
      </Group>
    </View>,

    <Group key="sair">
      <Row
        title="Sair da conta"
        titleColor={c.danger}
        onPress={() => router.replace('/onboarding')}
      />
    </Group>,
  ];

  const fade = useEdgeFade();
  return (
    <View style={styles.page}>
      <PageHeader title="Ajustes" subtitle="Conta, preferências e integrações" />
      <View style={{ flex: 1 }}>
        <ScrollView
          {...fade.scrollProps}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {sections.map((s, i) => (
            <Appear key={s.key} delay={i * 50} distance={12}>
              {s}
            </Appear>
          ))}
        </ScrollView>
        {fade.edges}
      </View>
    </View>
  );
}

/**
 * Tempo de resposta medido neste aparelho desde que o app abriu (ver perf.ts): a última
 * medida de cada etapa, para conferir se Mapa, Kyte e WhatsApp estão abrindo rápido.
 */
function speedSection(inset: number) {
  const last = new Map<string, number>();
  for (const e of perfEntries()) last.set(e.name, e.ms);
  if (!last.size) return [];
  const fmt = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);
  return [
    <View key="tempo">
      <SectionHeader title="Tempo de resposta" />
      <Group inset={inset}>
        {[...last].map(([name, ms]) => (
          <Row key={name} title={name} value={fmt(ms)} />
        ))}
      </Group>
    </View>,
  ];
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 48, paddingTop: 36, gap: spacing[5] },
  content: { gap: spacing[8], paddingBottom: spacing[12] },
});
