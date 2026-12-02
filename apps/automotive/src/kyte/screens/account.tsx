import { brlCents, composeBalanceMessage, spokenName } from '@goclient/core';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { composeWhatsApp } from '../../integrations/contact';
import { useTabBarSpace } from '../../layout/form-factor';
import { Touchable } from '../../ui/primitives';
import {
  type AccountMove,
  accountTimeline,
  brl,
  comandaDate,
  type KyteCustomer,
  type KyteSale,
} from '../model';
import { useAccountPayments } from '../store';
import { KIcon, KY, Text, useKySize } from '../ui';

/**
 * Aba CONTA da ficha do cliente (pedido do usuário em 29/11/2026): os cards de antes (Saldo),
 * a linha do tempo das movimentações (vendas do Kyte e recebimentos registrados pelo Lucas) e,
 * no rodapé, o card "Situação atual" com o botão "Atualizar cliente", que abre a conversa do
 * WhatsApp com a mensagem pronta (a pessoa toca em enviar).
 */
export function AccountTab({
  c,
  sales,
  field,
}: {
  c: KyteCustomer;
  sales: KyteSale[];
  field: (label: string, value: string) => React.ReactNode;
}) {
  const s = useKySize();
  const tabSpace = useTabBarSpace();
  const payments = useAccountPayments();
  const moves = accountTimeline(sales, payments, { name: c.name, phone: c.phone });

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: s.pad, gap: 14, paddingBottom: 24 }}
      >
        {field('Saldo', c.balance == null ? '—' : brl(c.balance))}
        <Text size={s.small} color={KY.sub}>
          Saldo negativo = o cliente deve; positivo = crédito com a loja.
        </Text>
        <Text size={s.sub} weight="semibold" style={{ marginTop: 10 }}>
          Linha do tempo
        </Text>
        {moves.length ? (
          <View>
            {moves.map((m, i) => (
              <TimelineRow key={m.id} m={m} last={i === moves.length - 1} />
            ))}
          </View>
        ) : (
          <Text size={s.sub} color={KY.sub}>
            Nenhuma movimentação deste cliente nas vendas lidas do Kyte.
          </Text>
        )}
        <Text size={s.small} color={KY.faint}>
          Vendas lidas do Kyte e recebimentos registrados pelo Lucas. O saldo oficial é o da Conta
          do Kyte.
        </Text>
      </ScrollView>
      <View
        style={{
          paddingHorizontal: s.pad,
          paddingTop: 8,
          paddingBottom: tabSpace + (s.phone ? 10 : 18),
        }}
      >
        <StatusCard
          c={c}
          boughtToday={moves.some((m) => m.kind !== 'payment' && isToday(m.date))}
        />
      </View>
    </View>
  );
}

const isToday = (ms: number) => new Date(ms).toDateString() === new Date().toDateString();

const TONE: Record<AccountMove['kind'], { dot: string; icon: string }> = {
  fiado: { dot: KY.red, icon: 'cart-outline' },
  'paid-sale': { dot: KY.faint, icon: 'checkmark' },
  payment: { dot: KY.greenInk, icon: 'cash-outline' },
};

/** Uma linha: bolinha + traço à esquerda (a linha do tempo) e o cartão da movimentação. */
function TimelineRow({ m, last }: { m: AccountMove; last: boolean }) {
  const s = useKySize();
  const dot = s.phone ? 40 : 48;
  const tone = TONE[m.kind];
  const value =
    m.kind === 'fiado'
      ? `− ${brlCents(m.amount)}`
      : m.kind === 'payment'
        ? `+ ${brlCents(m.amount)}`
        : brlCents(m.amount);
  const valueColor = m.kind === 'fiado' ? KY.red : m.kind === 'payment' ? KY.greenInk : KY.sub;
  const note =
    m.kind === 'fiado'
      ? 'Foi para a conta'
      : m.kind === 'payment'
        ? 'Abateu da conta'
        : 'Pago na hora';
  return (
    <View style={{ flexDirection: 'row', gap: s.phone ? 16 : 20 }}>
      <View style={{ width: dot, alignItems: 'center' }}>
        <View
          style={{
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            backgroundColor: tone.dot,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 18,
          }}
        >
          <KIcon name={tone.icon as never} size={dot * 0.55} color="#FFFFFF" />
        </View>
        {!last && <View style={{ flex: 1, width: 3, backgroundColor: KY.line, marginTop: 6 }} />}
      </View>
      <View
        style={{
          flex: 1,
          backgroundColor: KY.card,
          borderRadius: 16,
          paddingHorizontal: 22,
          paddingVertical: 16,
          marginBottom: last ? 0 : 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text size={s.sub} weight="semibold" lines={1}>
            {m.title}
          </Text>
          <Text size={s.small} color={KY.sub} lines={1}>
            {m.date ? comandaDate(m.date) : 'Sem data'}
            {m.detail ? `  ·  ${m.detail}` : ''}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text size={s.sub} weight="bold" color={valueColor}>
            {value}
          </Text>
          <Text size={s.small} color={KY.faint}>
            {note}
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Rodapé: "Situação atual" com o valor à direita e "Atualizar cliente" pelo WhatsApp. */
function StatusCard({ c, boughtToday }: { c: KyteCustomer; boughtToday: boolean }) {
  const s = useKySize();
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const cents = c.balance == null ? null : Math.round(c.balance * 100);
  const label =
    cents == null
      ? 'Saldo não lido'
      : cents < 0
        ? 'Em débito'
        : cents > 0
          ? 'Em crédito'
          : 'Em dia';
  const color = cents == null ? KY.sub : cents < 0 ? KY.red : cents > 0 ? KY.greenInk : KY.ink;

  const update = () => {
    if (cents == null) return setMsg('O saldo deste cliente ainda não foi lido do Kyte.');
    if (!c.phone) return setMsg('Este cliente não tem celular no Kyte.');
    const name = spokenName(c.name);
    const text = composeBalanceMessage({ name, balanceCents: cents, afterPurchase: boughtToday });
    if (composeWhatsApp({ to: name, phone: c.phone, text }, router) === 'invalid')
      setMsg('O celular deste cliente não parece válido no Kyte.');
  };

  const button = (
    <Touchable
      onPress={update}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        height: s.phone ? 76 : 96,
        paddingHorizontal: s.phone ? 26 : 34,
        borderRadius: 999,
        backgroundColor: KY.wa,
      }}
    >
      <KIcon name="logo-whatsapp" size={s.icon - 4} color="#FFFFFF" />
      <Text size={s.sub} weight="semibold" color="#FFFFFF">
        Atualizar cliente
      </Text>
    </Touchable>
  );

  return (
    <View
      style={{
        backgroundColor: KY.card,
        borderRadius: s.phone ? 28 : 36,
        padding: s.phone ? 18 : 22,
        paddingLeft: s.phone ? 26 : 32,
        gap: 14,
        borderWidth: 1,
        borderColor: KY.line,
      }}
    >
      <View
        style={{
          flexDirection: s.phone ? 'column' : 'row',
          alignItems: s.phone ? 'stretch' : 'center',
          gap: s.phone ? 16 : 28,
        }}
      >
        <View
          style={[{ flexDirection: 'row', alignItems: 'center' }, s.phone ? null : { flex: 1 }]}
        >
          <View style={{ flex: 1 }}>
            <Text size={s.sub} weight="semibold">
              Situação atual
            </Text>
            <Text size={s.small} color={KY.sub}>
              {label}
            </Text>
          </View>
          <Text size={s.big} weight="bold" color={color}>
            {cents == null ? '—' : brlCents(cents)}
          </Text>
        </View>
        {button}
      </View>
      {msg && (
        <Text size={s.small} color={KY.sub}>
          {msg}
        </Text>
      )}
    </View>
  );
}
