import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';
import { LucasIntro } from '../../havena/cloud-intro';
import { usePhone } from '../../layout/form-factor';
import { ClientsScene, RouteScene, VoiceScene, WhatsAppScene } from '../../onboarding/scenes';
import { OnboardingStage, StageButton } from '../../onboarding/stage';
import { ThemeScope, useColors } from '../../theme';
import { usePageTransition } from '../../ui/motion';

/**
 * Onboarding — 1) a nuvem do Lucas se forma e sai; 2) quatro etapas numa tela só (clientes do
 * Kyte, rota, WhatsApp e Lucas). Refeito em 02/12/2026 a partir da referência do usuário:
 * sempre escuro, cartões grandes empilhados e soltos, folha com fio azul embaixo (celular) ou
 * na direita (multimídia). Ver `onboarding/stage.tsx` e `onboarding/scenes.tsx`.
 */
export default function Welcome() {
  const router = useRouter();
  const [phase, setPhase] = useState<'logo' | 'content'>('logo');
  // Sair para as permissões: a página recua e desfoca antes de trocar (ver usePageTransition).
  const page = usePageTransition();
  return (
    <Animated.View style={[{ flex: 1 }, page.style]}>
      {phase === 'logo' ? (
        // A abertura (logo) é preta; as páginas seguem o tema do app (claro por padrão).
        <ThemeScope mode="dark">
          <Intro onDone={() => setPhase('content')} />
        </ThemeScope>
      ) : (
        <Pages onDone={() => page.leave(() => router.push('/onboarding/permissoes'))} />
      )}
    </Animated.View>
  );
}

/**
 * Abertura: só a nuvem do Lucas, sem o nome (pedido de 26/11/2026). Ela se forma bolha por
 * bolha, abre os olhos, olha em volta e some (ver `havena/cloud-intro.tsx`).
 */
function Intro({ onDone }: { onDone: () => void }) {
  const c = useColors();
  const phone = usePhone();
  return (
    <View style={[styles.center, { backgroundColor: c.background }]}>
      <LucasIntro size={phone ? 260 : 300} onDone={onDone} />
    </View>
  );
}

const PAGES = [
  {
    key: 'clientes',
    title: 'Seus clientes do Kyte sempre à mão',
    text: 'Clientes, vendas e a conta de cada um, no celular e na multimídia do carro.',
    scene: <ClientsScene />,
  },
  {
    key: 'rotas',
    title: 'O dia inteiro numa rota',
    text: 'Monte a rota no celular e siga parada por parada, com voz, também no carro.',
    scene: <RouteScene />,
  },
  {
    key: 'whatsapp',
    title: 'Avise que está chegando',
    text: 'O WhatsApp da equipe dentro do app. A mensagem fica pronta, você só toca em enviar.',
    scene: <WhatsAppScene />,
  },
  {
    key: 'lucas',
    title: 'Fale com o Lucas',
    text: 'Pergunte pelo próximo cliente ou registre um pagamento sem tirar as mãos do volante.',
    scene: <VoiceScene />,
  },
];

/** Páginas de apresentação: deslizar para os lados ou tocar em Continuar. */
function Pages({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const page = PAGES[index] as (typeof PAGES)[number];
  const last = index === PAGES.length - 1;
  const next = () => (last ? onDone() : setIndex(index + 1));
  const indexRef = useRef(index);
  indexRef.current = index;
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) =>
        Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderRelease: (_e, g) => {
        if (g.dx < -50 && indexRef.current < PAGES.length - 1) setIndex(indexRef.current + 1);
        else if (g.dx > 50 && indexRef.current > 0) setIndex(indexRef.current - 1);
      },
    }),
  ).current;
  return (
    <View style={{ flex: 1 }} {...swipe.panHandlers}>
      <OnboardingStage
        stepKey={page.key}
        scene={page.scene}
        title={page.title}
        text={page.text}
        dots={{ index, count: PAGES.length }}
        onSkip={last ? undefined : onDone}
        actions={<StageButton label={last ? 'Começar' : 'Continuar'} onPress={next} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
