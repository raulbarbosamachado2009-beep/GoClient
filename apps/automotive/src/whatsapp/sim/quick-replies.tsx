import { Pressable, ScrollView, Text, View } from 'react-native';
import { FONT } from '../../theme';

/**
 * Mensagens rápidas em cima do campo de mensagem (pedido de 03/12/2026): tocar numa etiqueta
 * escreve a mensagem no campo, para a pessoa conferir e enviar (nada sai sozinho).
 *
 * A chave Pix é de exemplo: no app instalado vem do cadastro da empresa.
 */
export const PIX_KEY_EXAMPLE = 'pix@suaempresa.com.br';

function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export function quickReplies(pixKey = PIX_KEY_EXAMPLE): { label: string; text: string }[] {
  return [
    {
      label: 'Chave Pix',
      text: `Segue a nossa chave Pix para o pagamento: ${pixKey}. Quando fizer, me manda o comprovante, por favor.`,
    },
    { label: 'Estamos chegando', text: 'Olá! Estamos chegando em poucos minutos.' },
    {
      label: 'Agradecer',
      text: 'Muito obrigado pela compra! Qualquer coisa, é só chamar.',
    },
    {
      label: 'Oferecer visita',
      text: `${greeting()}, tudo bem? Como está o seu estoque hoje? Posso passar aí para te atender?`,
    },
  ];
}

export function QuickReplies({
  onPick,
  size,
  height,
  gap,
  pad,
  bg,
  ink,
  border,
}: {
  onPick: (text: string) => void;
  /** Tamanho da letra. */
  size: number;
  height: number;
  gap: number;
  /** Recuo das pontas da faixa. */
  pad: number;
  bg: string;
  ink: string;
  border: string;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap, paddingHorizontal: pad }}
      keyboardShouldPersistTaps="handled"
    >
      {quickReplies().map((q) => (
        <Pressable
          key={q.label}
          accessibilityRole="button"
          accessibilityLabel={`Mensagem rápida: ${q.label}`}
          onPress={() => onPick(q.text)}
          style={({ pressed }) => ({
            height,
            paddingHorizontal: Math.round(height * 0.45),
            borderRadius: height / 2,
            backgroundColor: bg,
            borderWidth: 1,
            borderColor: border,
            justifyContent: 'center',
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <View>
            <Text
              numberOfLines={1}
              style={{ fontFamily: FONT.displayMedium, fontSize: size, color: ink }}
            >
              {q.label}
            </Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}
