import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { balanceKeys, useMyBalance, useRecordSettlement } from '@/api/balance';
import { coupleKey, useCouple, type Person as CouplePerson } from '@/api/expenses';
import { CURRENCY_SYMBOL, formatAmountInput, formatMoney, parseMoneyInput, toInputText } from '@/lib/money';
import { halfOf, paymentProblem, settleDirection, settleErrorMessage, settleLead, type SettleMethod } from '@/lib/settle';
import { Avatar } from '@/ui/Avatar';
import type { AvatarId } from '@/lib/avatars';
import { Callout } from '@/ui/Form';
import { hapticSuccess } from '@/ui/haptics';
import { Icon, type IconName } from '@/ui/Icon';
import { NavButton, Pending, Screen } from '@/ui/Screen';
import { amountWidth } from '@/ui/ExpenseForm';
import { font, space, noFocusRing, touch } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

const METHODS: { id: SettleMethod; icon: IconName }[] = [
  { id: 'transfer', icon: 'bank' },
  { id: 'cash', icon: 'cash' },
  { id: 'other', icon: 'dots' },
];

// 09 · Saldar cuentas: records a payment made outside the app, full or partial, never more than what is owed.
export default function Settle() {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const client = useQueryClient();
  const couple = useCouple();
  const balance = useMyBalance();

  if (!couple.data || balance.data === undefined) {
    return (
      <Screen title={m.settleScreen.title} back="back">
        <Pending failed={couple.isError || balance.isError} onRetry={() => [coupleKey, balanceKeys.balance].forEach((queryKey) => client.invalidateQueries({ queryKey }))} />
      </Screen>
    );
  }

  const direction = settleDirection(balance.data, couple.data.me, couple.data.partner);
  if (!direction) {
    return (
      <Screen title={m.settleScreen.title} back="back">
        <Text style={[type.heading, { textAlign: 'center', marginTop: space[8] }]}>{m.settleScreen.even}</Text>
        <Text style={[type.body, { color: color.textSecondary, textAlign: 'center' }]}>{m.settleScreen.nothingPending}</Text>
      </Screen>
    );
  }

  // Key on the amount owed: if the partner records a payment meanwhile, the form starts over from the new balance.
  return <SettleForm key={direction.owedMinor} couple={couple.data} direction={direction} />;
}

function SettleForm({ couple, direction }: { couple: NonNullable<ReturnType<typeof useCouple>['data']>; direction: { from: CouplePerson; to: CouplePerson; owedMinor: number } }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const { currency } = couple;
  const { from, to, owedMinor } = direction;
  const record = useRecordSettlement();
  const [amountText, setAmountText] = useState(toInputText(owedMinor, currency));
  const [method, setMethod] = useState<SettleMethod>('transfer');
  const input = useRef<TextInputInstance>(null);

  const amountMinor = parseMoneyInput(amountText, currency);
  const problem = paymentProblem(amountMinor, owedMinor);
  const half = halfOf(owedMinor);
  const fmt = (minor: number) => formatMoney(minor, currency);
  // Todo · La mitad · Otro (V3-Saldar): which one is on follows the amount, so typing a figure turns on Otro.
  const options = [
    { id: 'all', label: m.settleScreen.all, minor: owedMinor },
    ...(half > 0 && half < owedMinor ? [{ id: 'half', label: m.settleScreen.half(fmt(half)), minor: half }] : []),
  ];
  const picked = options.find((o) => o.minor === amountMinor)?.id ?? 'other';
  const symbol = CURRENCY_SYMBOL[currency];
  // € after the figure (as in Nuevo gasto); $ and US$ before.
  const symbolAfter = currency === 'EUR';

  const submit = () =>
    record.mutate(
      { amountMinor, method },
      {
        onSuccess: (saved) => {
          hapticSuccess();
          router.replace({ pathname: '/settle/done', params: { id: saved.id, amount: String(saved.amountMinor), method: saved.method, from: saved.fromUser, to: saved.toUser } });
        },
      },
    );

  return (
    <Screen
      title={m.settleScreen.title}
      back="back"
      footer={
        <View style={{ gap: space[2] }}>
          {record.isError && (
            <Text style={[type.label, { color: color.negative, textAlign: 'center' }]} accessibilityLiveRegion="polite">
              {settleErrorMessage(record.error, m)}
            </Text>
          )}
          <NavButton
            label={problem ? m.settleScreen.record : m.settleScreen.recordAmount(fmt(amountMinor))}
            onPress={submit}
            disabled={problem !== null || !couple.partnerJoined}
            loading={record.isPending}
          />
        </View>
      }
    >
      <View style={styles.people} accessible accessibilityLabel={settleLead(from, to, owedMinor, currency, m)}>
        <Person name={from.name} avatar={from.avatar} isMe={from.id === couple.me.id} />
        <DashedArrow color={color.ink} />
        <Person name={to.name} avatar={to.avatar} isMe={to.id === couple.me.id} />
      </View>

      {!couple.partnerJoined && (
        <Callout icon="bell">{m.settleScreen.waitingPartner(couple.partner.name)}</Callout>
      )}

      {/* v3: who pays whom, the amount as a hero figure (typed straight into it), and what is outstanding in total. */}
      <View style={styles.amountBlock}>
        <Text style={[type.body, { color: color.textSecondary, fontSize: 14, textAlign: 'center' }]}>{m.settleScreen.pays(from.name, to.name)}</Text>
        <View style={styles.amountRow}>
          {!symbolAfter && <Text style={styles.symbol}>{symbol}</Text>}
          <TextInput
            ref={input}
            accessibilityLabel={m.settleScreen.amountA11y(currency)}
            value={amountText}
            onChangeText={(text) => setAmountText(formatAmountInput(text, currency))}
            placeholder="0"
            placeholderTextColor={color.textTertiary}
            keyboardType={currency === 'COP' ? 'number-pad' : 'decimal-pad'}
            inputMode={currency === 'COP' ? 'numeric' : 'decimal'}
            selectTextOnFocus
            // Sized to its digits so the symbol stays next to the number, centred together.
            style={[styles.amountInput, { width: amountWidth(amountText) }]}
          />
          {symbolAfter && <Text style={styles.symbol}>{symbol}</Text>}
        </View>
        <Text style={[type.label, { fontFamily: font.body, fontSize: 13, color: color.textTertiary, textAlign: 'center' }]}>
          {m.settleScreen.pendingTotal(fmt(owedMinor))}
        </Text>
        {problem === 'too_much' && (
          <Text style={[type.label, { color: color.negative, textAlign: 'center' }]} accessibilityLiveRegion="polite">
            {m.settleScreen.tooMuch(fmt(owedMinor))}
          </Text>
        )}
      </View>

      <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel={m.settleScreen.howMuch}>
        {[...options, { id: 'other', label: m.settleScreen.other, minor: null }].map((o) => {
          const on = picked === o.id;
          return (
            <Pressable
              key={o.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => (o.minor === null ? input.current?.focus() : setAmountText(toInputText(o.minor, currency)))}
              style={[styles.pill, on && styles.inkOn]}
            >
              <Text style={[styles.pillText, on && { color: color.onPrimary }]} numberOfLines={1}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: space[2] }}>
        <Text style={[type.label, { color: color.textSecondary }]}>{m.settleScreen.how}</Text>
        <View style={styles.methods} accessibilityRole="radiogroup">
          {METHODS.map((opt) => {
            const on = method === opt.id;
            const label = m.activity.methods[opt.id];
            return (
              <Pressable
                key={opt.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={label}
                onPress={() => setMethod(opt.id)}
                style={[styles.method, on && styles.methodOn]}
              >
                <Icon name={opt.icon} size={22} color={on ? color.onPrimary : color.ink} />
                {/* 14 px with tight tracking so "Transferencia" fits a third of a 360 px phone. */}
                <Text style={[type.row, { fontFamily: font.bodySemi, fontSize: 14, letterSpacing: -0.2, color: on ? color.onPrimary : color.ink }]} numberOfLines={1}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Callout icon="bank" tone="neutral">
        {m.settleScreen.onlyRecords}
      </Callout>
    </Screen>
  );
}

/** The dashed arrow of V3-Saldar, from who pays to who gets paid . */
function DashedArrow({ color }: { color: string }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={96} height={24} viewBox="0 0 96 24">
        <Path d="M4 12h80" stroke={color} strokeWidth={2} strokeDasharray="4 5" strokeLinecap="round" />
        <Path d="M78 5l8 7-8 7" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

function Person({ name, avatar, isMe }: { name: string; avatar: AvatarId | null; isMe: boolean }) {
  const { type } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Avatar name={name} isMe={isMe} avatar={avatar} size={56} />
      <Text style={[type.row, { fontFamily: font.bodySemi, fontSize: 14 }]}>{name}</Text>
    </View>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  people: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: space[2] },
  amountBlock: { alignItems: 'center', gap: 2 },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', gap: 6 },
  symbol: { fontFamily: font.bodyMedium, fontSize: 26, color: color.textSecondary },
  // A large figure with no box around it; no focus ring on web (the caret shows focus).
  amountInput: { ...type.figureHero, flexShrink: 1, maxWidth: '78%', textAlign: 'center', color: color.ink, padding: 0, minHeight: 64, ...noFocusRing },
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  pill: { minHeight: touch, paddingHorizontal: space[4], borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontFamily: font.bodySemi, fontSize: 14, color: color.ink },
  inkOn: { backgroundColor: color.ink },
  methods: { flexDirection: 'row', gap: space[2] },
  method: {
    flex: 1,
    minHeight: 76,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    borderRadius: 18,
    backgroundColor: color.surface,
    paddingHorizontal: space[1],
  },
  // v3: the chosen way is filled with ink, like a selected chip.
  methodOn: { backgroundColor: color.ink },
}));
