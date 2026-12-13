import { useState } from 'react';
import { Platform, View } from 'react-native';
import { IS_APP } from '../../platform';
import { useColors } from '../../theme';
import { AppIcon, Group, ProgressBar, Row, SectionHeader, Segmented } from '../../ui/primitives';
import {
  deletePack,
  downloadPack,
  type PackState,
  pauseDownload,
  RADII,
  RADIUS_MB,
  useOfflinePack,
} from './pack';

const mb = (bytes: number) => `${Math.round(bytes / 1048576)} MB`;
const day = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
};

function describe(s: PackState): string {
  switch (s.status) {
    case 'downloading':
      return s.total
        ? `Baixando… ${Math.floor((s.done / s.total) * 100)}% · ${mb(s.bytes)}`
        : 'Preparando o download…';
    case 'indexing':
      return s.total
        ? `Preparando a busca… ${Math.floor((s.done / s.total) * 100)}%`
        : 'Preparando a busca…';
    case 'paused':
      return `Pausado em ${s.total ? Math.floor((s.done / s.total) * 100) : 0}%`;
    case 'error':
      return s.error ?? 'Não deu para baixar. Toque para continuar.';
    case 'ready':
      return s.meta
        ? `Raio de ${s.meta.radiusKm} km · ${mb(s.meta.bytes)} · baixado em ${day(s.meta.date)}${
            s.error ? ` · ${s.error}` : ''
          }`
        : 'Pronto';
    default:
      return 'Rotas e busca sem internet em volta de onde você está';
  }
}

/**
 * Ajustes → Mapa sem internet: escolhe o raio, baixa (com pausa e continuação) e apaga o mapa
 * da região. O download roda por trás (o app continua livre enquanto baixa).
 */
export function OfflineMapSection({ ic, inset }: { ic: number; inset: number }) {
  const c = useColors();
  const s = useOfflinePack();
  const [radius, setRadius] = useState<number>(s.meta?.radiusKm ?? 50);
  const installed = IS_APP;
  const busy = s.status === 'downloading' || s.status === 'indexing';
  const start = () => void downloadPack(radius);

  return (
    <View>
      <SectionHeader title="Mapa sem internet" />
      <Group inset={inset}>
        <Row
          leading={<AppIcon icon="cloud-download" color="#30D158" size={ic} />}
          title="Mapa da região"
          subtitle={
            installed ? describe(s) : 'No app instalado: baixe a região para andar sem internet'
          }
          value={
            !installed
              ? undefined
              : s.status === 'none'
                ? 'Baixar'
                : s.status === 'downloading'
                  ? 'Pausar'
                  : s.status === 'paused' || s.status === 'error'
                    ? 'Continuar'
                    : undefined
          }
          onPress={
            !installed
              ? undefined
              : s.status === 'downloading'
                ? pauseDownload
                : s.status === 'none' || s.status === 'paused' || s.status === 'error'
                  ? start
                  : undefined
          }
          footer={
            busy || s.status === 'paused' ? (
              <ProgressBar value={s.total ? s.done / s.total : 0} />
            ) : undefined
          }
        />
        {!busy && (
          <Row
            title="Raio"
            subtitle={`Cerca de ${RADIUS_MB[radius]} MB em volta de onde você está`}
            trailing={
              <Segmented<string>
                value={String(radius)}
                onChange={(v) => setRadius(Number(v))}
                segmentWidth={ic > 80 ? 150 : 92}
                options={RADII.map((r) => ({ value: String(r), label: `${r} km` }))}
              />
            }
          />
        )}
        {installed && s.status === 'ready' && (
          <Row
            title="Baixar de novo aqui"
            subtitle="Atualiza o mapa e troca o raio"
            value="Baixar"
            onPress={start}
          />
        )}
        {installed && (s.status === 'ready' || s.status === 'paused' || s.status === 'error') && (
          <Row title="Apagar mapa baixado" titleColor={c.danger} onPress={deletePack} />
        )}
      </Group>
    </View>
  );
}
