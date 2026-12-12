// A legal text (Términos y condiciones, Política de privacidad): date, intro, numbered sections and a button that
// writes to us. Reachable signed out (from Crea tu cuenta) and signed in (from Ajustes).
import { Linking, StyleSheet, Text, View } from 'react-native';
import { LEGAL_CONTACT, type LegalDoc } from '@/i18n/legal/types';
import { NavButton, Screen } from './Screen';
import { font, radius, space } from './tokens';
import { makeStyles, useTheme } from './theme';

export function LegalScreen({ title, doc }: { title: string; doc: LegalDoc }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <Screen title={title} back="back">
      {/* v3: the effective date as a chip, the intro in full ink, the sections on one card with lines between. */}
      <View style={styles.date}>
        <Text style={[type.label, { color: color.meTintText }]}>{doc.effective}</Text>
      </View>
      <Text style={[type.body, { lineHeight: 25 }]}>{doc.intro}</Text>
      <View style={styles.card}>
        {doc.sections.map((section, i) => (
          <View key={section.heading} style={[styles.section, i > 0 && styles.divider]}>
            <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 16 }]} accessibilityRole="header">
              {section.heading}
            </Text>
            {section.paragraphs.map((p, j) => (
              <Text key={j} style={[type.body, { color: color.textSecondary, fontSize: 15, lineHeight: 23 }]}>
                {p}
              </Text>
            ))}
          </View>
        ))}
      </View>
      <View style={styles.contact}>
        <NavButton label={doc.contact} kind="secondary" onPress={() => Linking.openURL(`mailto:${LEGAL_CONTACT.email}`).catch(() => {})} />
        <Text style={[type.label, { color: color.textSecondary, textAlign: 'center' }]} selectable>
          {LEGAL_CONTACT.email}
        </Text>
      </View>
    </Screen>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  date: { alignSelf: 'flex-start', minHeight: 28, justifyContent: 'center', paddingHorizontal: space[3], borderRadius: 14, backgroundColor: color.meTint },
  card: { backgroundColor: color.surface, borderRadius: radius.card, paddingHorizontal: space[4] },
  section: { gap: space[2], paddingVertical: space[4] },
  divider: { borderTopWidth: 1, borderTopColor: color.line },
  contact: { gap: space[2], marginTop: space[4] },
}));
