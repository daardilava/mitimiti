import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { LEGAL_CONTACT } from '@/i18n/legal/types';
import { Icon, type IconName } from '@/ui/Icon';
import { Screen } from '@/ui/Screen';
import { font, radius, space } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

// 13b · Información legal (v3: V3-Legal), from Ajustes › Cuenta: the two legal texts, how to write to us, where to
// delete the account, and who is responsible for the data.
export default function Legal() {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const t = m.legalInfo;
  const rows: { icon: IconName; title: string; detail: string; onPress: () => void }[] = [
    { icon: 'lock', title: m.privacy.title, detail: m.privacy.effective, onPress: () => router.push('/privacy') },
    { icon: 'doc', title: m.terms.title, detail: m.terms.effective, onPress: () => router.push('/terms') },
    { icon: 'mail', title: t.writeUs, detail: LEGAL_CONTACT.email, onPress: () => Linking.openURL(`mailto:${LEGAL_CONTACT.email}`).catch(() => {}) },
    { icon: 'trash', title: t.deleteTitle, detail: t.deleteDetail, onPress: () => router.push('/delete-account') },
  ];

  return (
    <Screen title={t.title} back="back">
      <View style={[styles.card, styles.lead]}>
        <Icon name="doc" size={22} color={color.textStrong2} />
        <Text style={[type.body, { flex: 1, fontSize: 14, lineHeight: 20, color: color.textStrong2 }]}>{t.lead}</Text>
      </View>

      <View style={{ gap: space[2] }}>
        {rows.map((r) => (
          <Pressable key={r.title} accessibilityRole="button" onPress={r.onPress} style={({ pressed }) => [styles.card, styles.row, pressed && { opacity: 0.7 }]}>
            <View style={styles.tile}>
              <Icon name={r.icon} size={20} color={color.ink} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 16 }]}>{r.title}</Text>
              <Text style={[type.label, { fontFamily: font.body, fontSize: 13, color: color.textSecondary }]}>
                {r.detail}
              </Text>
            </View>
            <Icon name="forward" size={18} color={color.iconOff} />
          </Pressable>
        ))}
      </View>

      <View style={[styles.card, { padding: space[4], gap: 2 }]}>
        <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 15 }]} accessibilityRole="header">
          {t.controller}
        </Text>
        <Text style={styles.small} selectable>
          {LEGAL_CONTACT.owner}
          {'\n'}
          {LEGAL_CONTACT.address}, {t.country}
          {'\n'}
          {LEGAL_CONTACT.email}
        </Text>
      </View>

      <Text style={[type.label, { fontFamily: font.body, fontSize: 12, color: color.textTertiary, textAlign: 'center' }]}>{t.footer(Constants.expoConfig?.version ?? '')}</Text>
    </Screen>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.card },
  lead: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: 14, paddingHorizontal: space[4] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: 14, paddingHorizontal: space[4] },
  tile: { width: 44, height: 44, borderRadius: 14, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 21, color: color.textSecondary },
}));
