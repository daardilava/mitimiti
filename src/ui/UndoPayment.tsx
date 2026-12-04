// "¿Deshacer este pago?": a payment recorded by mistake comes out of the history and the balance goes back to what it
// was. Opened from a payment in Historial and from Pago registrado. Either member can undo one (delete_settlement).
import { Text } from 'react-native';
import { useDeleteSettlement, type Settlement } from '@/api/balance';
import type { Couple } from '@/api/expenses';
import { paymentTitle } from '@/lib/activity';
import { formatMoney } from '@/lib/money';
import { Sheet } from './Capture';
import { NavButton } from './Screen';
import { useTheme } from './theme';
import { useI18n } from '@/i18n';

export function UndoPaymentSheet({
  payment,
  couple,
  visible,
  onClose,
  onUndone,
}: {
  payment: Pick<Settlement, 'id' | 'fromUser' | 'toUser' | 'amountMinor'>;
  couple: Couple;
  visible: boolean;
  onClose: () => void;
  onUndone?: () => void;
}) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const remove = useDeleteSettlement();
  const names = { [couple.me.id]: couple.me.name, [couple.partner.id]: couple.partner.name };
  // While the undo is in flight the sheet stays open (scrim, X and Android back do nothing): closing it would reset the
  // mutation and drop onUndone, leaving Pago registrado on screen for a payment that no longer exists.
  const close = () => {
    if (remove.isPending) return;
    remove.reset();
    onClose();
  };
  const undo = () =>
    remove.mutate(payment.id, {
      onSuccess: () => {
        onClose();
        onUndone?.();
      },
    });

  return (
    <Sheet visible={visible} title={m.undoPayment.title} onClose={close}>
      <Text style={[type.body, { fontSize: 15, color: color.textSecondary, marginBottom: 6 }]}>
        {m.undoPayment.body(paymentTitle(payment, names, m), formatMoney(payment.amountMinor, couple.currency))}
      </Text>
      {remove.isError && (
        <Text style={[type.label, { color: color.negative }]} accessibilityRole="alert">
          {m.undoPayment.failed}
        </Text>
      )}
      <NavButton label={m.undoPayment.confirm} kind="danger" onPress={undo} loading={remove.isPending} />
      <NavButton label={m.undoPayment.cancel} kind="secondary" onPress={close} disabled={remove.isPending} />
    </Sheet>
  );
}
