import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Animated } from 'react-native';
import { markOnboarded } from '../../auth/session';
import { requestPermission } from '../../onboarding/permissions';
import { PermissionScene } from '../../onboarding/scenes';
import { OnboardingStage, StageButton } from '../../onboarding/stage';
import { ThemeScope } from '../../theme';
import { usePageTransition } from '../../ui/motion';
import type { IconName } from '../../ui/primitives';

interface Step {
  kind: 'location' | 'microphone';
  icon: IconName;
  /** Selo solto na ilustração: o que a permissão libera. */
  chip: string;
  title: string;
  text: string;
}

const STEPS: Step[] = [
  {
    kind: 'location',
    icon: 'location',
    chip: 'Rotas até os clientes',
    title: 'Permitir localização',
    text: 'Para traçar rotas até seus clientes. Usada só com o app aberto.',
  },
  {
    kind: 'microphone',
    icon: 'mic',
    chip: 'Conversar com o Lucas',
    title: 'Permitir microfone',
    text: 'Para conversar com o Lucas. Ele só escuta quando você chama.',
  },
];

/**
 * Onboarding — uma tela por permissão (celular e multimídia), no mesmo molde escuro das
 * etapas (02/12/2026): ícone grande com anéis pulsando, título e subtítulo na folha e os
 * botões embaixo. "Permitir" abre o pedido do
 * próprio sistema; "Agora não" segue sem ela (dá para mudar depois em Ajustes).
 */
export default function Permissions() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const cur = STEPS[Math.min(step, STEPS.length - 1)] as Step;
  const page = usePageTransition();
  const next = () => {
    if (step + 1 < STEPS.length) return setStep(step + 1);
    // A apresentação acabou: nas próximas aberturas o app vai direto ao login (ou ao Mapa).
    markOnboarded();
    page.leave(() => router.replace('/onboarding/login'));
  };
  return (
    <ThemeScope mode="dark">
      <Animated.View style={[{ flex: 1 }, page.style]}>
        <OnboardingStage
          stepKey={cur.kind}
          scene={<PermissionScene icon={cur.icon} chip={cur.chip} />}
          title={cur.title}
          text={cur.text}
          dots={{ index: step, count: STEPS.length }}
          actions={
            <>
              <StageButton
                label="Permitir"
                onPress={() => {
                  requestPermission(cur.kind).finally(next);
                }}
              />
              <StageButton label="Agora não" variant="plain" onPress={next} />
            </>
          }
        />
      </Animated.View>
    </ThemeScope>
  );
}
