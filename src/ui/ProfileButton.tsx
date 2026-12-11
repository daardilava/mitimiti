// The avatar at the right of a tab's header (DESIGN_V3.md §6): your initial or character, 44 px; it opens Ajustes.
// Ajustes is still a tab too (docs/DESIGN.md D8), so this is a shortcut, not the only way there.
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useCouple } from '@/api/expenses';
import { Avatar } from './Avatar';
import { PressScale } from './Press';
import { touch } from './tokens';
import { useI18n } from '@/i18n';

export function ProfileButton() {
  const { m } = useI18n();
  const couple = useCouple();
  if (!couple.data) return <View style={styles.box} />;
  const { me } = couple.data;
  return (
    <PressScale accessibilityRole="button" accessibilityLabel={m.tabs.profile} onPress={() => router.navigate('/settings')} style={styles.box}>
      <Avatar name={me.name} isMe avatar={me.avatar} size={touch} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  box: { width: touch, height: touch, borderRadius: touch / 2, alignItems: 'center', justifyContent: 'center' },
});
