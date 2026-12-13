// Form pieces (v3, DESIGN_V3.md §6): labelled fields, pill chips, segmented control, radio cards and notices.
import { useState, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { Icon, type IconName } from './Icon';
import { PressScale } from './Press';
import { font, radius, space, touch, noFocusRing } from './tokens';
import { useI18n } from '@/i18n';
import { makeStyles, useTheme } from './theme';

/** A label above its control, with an optional hint or error below. */
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | null; children: ReactNode }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={{ gap: space[2] }}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? (
        <Text style={[type.label, { color: color.negative }]} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={[type.label, { color: color.textSecondary, fontFamily: font.body }]} accessibilityLiveRegion="polite">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

type TextFieldProps = TextInputProps & {
  ref?: Ref<TextInputInstance>;
  label: string;
  hint?: string;
  error?: string | null;
  /** Icon inside the field, before the text. */
  icon?: IconName;
  /** Control inside the field, after the text (e.g. show password). */
  trailing?: ReactNode;
};

export function TextField({ ref, label, hint, error, style, icon, trailing, ...input }: TextFieldProps) {
  const { color } = useTheme();
  const styles = useStyles();
  const border = !!error && { borderColor: color.negative };
  const field = (
    <TextInput
      ref={ref}
      accessibilityLabel={label}
      placeholderTextColor={color.textTertiary}
      style={icon || trailing ? [styles.inlineInput, style] : [styles.input, border, style]}
      {...input}
    />
  );
  return (
    <Field label={label} hint={hint} error={error}>
      {icon || trailing ? (
        <View style={[styles.input, styles.inputRow, border]}>
          {icon && <Icon name={icon} size={20} color={color.textSecondary} />}
          {field}
          {trailing}
        </View>
      ) : (
        field
      )}
    </Field>
  );
}

/** Search box without a visible label: magnifier, text, and a clear button once something is typed. */
export function SearchField({ value, onChangeText, placeholder, label, autoFocus, ring }: { value: string; onChangeText: (text: string) => void; placeholder: string; label: string; autoFocus?: boolean; /** v3 Movimientos: opened from the header, with a 2 px ink ring. */ ring?: boolean }) {
  const { m } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.input, styles.inputRow, styles.search, ring && styles.searchRing]}>
      <Icon name="search" size={20} color={color.textSecondary} />
      <TextInput
        accessibilityLabel={label}
        accessibilityRole="search"
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={color.textTertiary}
        autoCorrect={false}
        returnKeyType="search"
        autoFocus={autoFocus}
        style={styles.inlineInput}
      />
      {value.length > 0 && (
        <Pressable accessibilityRole="button" accessibilityLabel={m.ui.clearSearch} onPress={() => onChangeText('')} hitSlop={8} style={styles.trailingButton}>
          <Icon name="close" size={18} color={color.textSecondary} />
        </Pressable>
      )}
    </View>
  );
}

/** Password with a lock icon and a show / hide button. */
export function PasswordField(props: Omit<TextFieldProps, 'icon' | 'trailing' | 'secureTextEntry'>) {
  const { m } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      icon="lock"
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      trailing={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? m.ui.hidePassword : m.ui.showPassword}
          onPress={() => setVisible((v) => !v)}
          hitSlop={8}
          style={styles.trailingButton}
        >
          <Icon name={visible ? 'eye' : 'eyeOff'} size={20} color={color.textSecondary} />
        </Pressable>
      }
      {...props}
    />
  );
}

/** Square check with its label; the label can hold links. */
export function Checkbox({ checked, onToggle, label, children }: { checked: boolean; onToggle: () => void; label: string; children: ReactNode }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.checkRow}>
      <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }} onPress={onToggle} hitSlop={10} style={styles.checkHit}>
        <View style={[styles.box, checked && styles.boxOn]}>{checked && <Icon name="check" size={16} color={color.onPrimary} />}</View>
      </Pressable>
      <Text style={[type.body, { flex: 1, fontSize: 15, color: color.textSecondary }]} onPress={onToggle}>
        {children}
      </Text>
    </View>
  );
}

/** Pill toggle: ink when selected. */
export function Chip({ label, selected, onPress, disabled }: { label: string; selected: boolean; onPress: () => void; disabled?: boolean }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <PressScale
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipOn, disabled && !selected && { opacity: 0.4 }]}
    >
      <Text style={[type.row, { fontSize: 15, fontFamily: font.bodySemi, color: selected ? color.onPrimary : color.ink }]}>{label}</Text>
    </PressScale>
  );
}

/** Card with a radio ring, a title and a line under it. Extra content shows only while selected. */
export function RadioCard({ title, detail, selected, onPress, children }: { title: string; detail: string; selected: boolean; onPress: () => void; children?: ReactNode }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.option, selected && styles.optionOn]}>
      <Pressable accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={onPress} style={styles.radioRow}>
        <View style={[styles.ring, { borderColor: selected ? color.ink : color.iconOff }]}>{selected && <View style={styles.dot} />}</View>
        <View style={{ flex: 1 }}>
          <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 17 }]}>{title}</Text>
          <Text style={[type.body, { color: color.textSecondary, fontSize: 15, lineHeight: 22 }]}>{detail}</Text>
        </View>
      </Pressable>
      {selected && children}
    </View>
  );
}

/** − value + control; buttons disable at the ends of the range. */
export function Stepper({ label, value, onDecrease, onIncrease, canDecrease, canIncrease }: { label: string; value: string; onDecrease: () => void; onIncrease: () => void; canDecrease: boolean; canIncrease: boolean }) {
  const { m } = useI18n();
  const { type } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.stepper} accessibilityLabel={`${label}: ${value}`}>
      <StepButton icon="minus" label={m.ui.less(label)} enabled={canDecrease} onPress={onDecrease} />
      <Text style={[type.row, { flex: 1, textAlign: 'center', fontFamily: font.bodyBold }]}>{value}</Text>
      <StepButton icon="plus" label={m.ui.more(label)} enabled={canIncrease} onPress={onIncrease} />
    </View>
  );
}

function StepButton({ icon, label, enabled, onPress }: { icon: IconName; label: string; enabled: boolean; onPress: () => void }) {
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <PressScale accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !enabled }} disabled={!enabled} onPress={onPress} style={[styles.stepButton, !enabled && { opacity: 0.4 }]}>
      <Icon name={icon} size={20} color={color.ink} />
    </PressScale>
  );
}

/** Two to four options side by side, one picked (a radiogroup). Every segment has text; v3: the picked one is a raised
 * surface knob with bold ink text on a surface3 track. */
export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string; icon?: IconName }[]; value: T; onChange: (id: T) => void }) {
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.segmented} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const selected = o.id === value;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.id)}
            style={({ pressed }) => [styles.segment, selected && styles.segmentOn, pressed && !selected && { opacity: 0.7 }]}
          >
            {o.icon && <Icon name={o.icon} size={16} color={selected ? color.onPrimary : color.textSecondary} />}
            <Text style={[styles.segmentText, selected && styles.segmentTextOn]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A notice with an icon: explains a consequence, never an error. Info is the v3 teal tint; neutral is grey. */
export function Callout({ icon, tone = 'info', children }: { icon: IconName; tone?: 'info' | 'neutral'; children: ReactNode }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  const fg = tone === 'info' ? color.meTintText : color.textSecondary;
  return (
    <View style={[styles.callout, { backgroundColor: tone === 'info' ? color.meTint : color.neutralTint }]}>
      <Icon name={icon} size={20} color={fg} />
      <Text style={[type.body, { flex: 1, color: fg, fontSize: 15, lineHeight: 22 }]}>{children}</Text>
    </View>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  label: { ...type.label, color: color.textSecondary },
  segmented: { flexDirection: 'row', gap: space[1], padding: space[1], borderRadius: radius.pill, backgroundColor: color.surface3 },
  segment: { flex: 1, minHeight: touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: space[2], borderRadius: radius.pill },
  segmentOn: { backgroundColor: color.surface, shadowColor: color.scrim, shadowOpacity: 0.14, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segmentText: { ...type.label, fontSize: 14, color: color.textSecondary },
  segmentTextOn: { color: color.ink, fontFamily: font.bodyBold },
  input: {
    ...type.body,
    height: 52,
    borderWidth: 1,
    borderColor: color.fieldBorder,
    borderRadius: radius.control,
    backgroundColor: color.surface,
    paddingHorizontal: space[4],
    color: color.ink,
  },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  // v3: search is a borderless pill.
  search: { borderWidth: 0, borderRadius: radius.pill, paddingLeft: 18 },
  searchRing: { borderWidth: 2, borderColor: color.ink },
  // The row draws the border; no second one around the inner input on web.
  inlineInput: { ...type.body, flex: 1, height: '100%', color: color.ink, ...noFocusRing },
  trailingButton: { width: touch, height: touch, marginRight: -space[3], alignItems: 'center', justifyContent: 'center' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: touch },
  checkHit: { width: touch, height: touch, marginLeft: -space[3], alignItems: 'center', justifyContent: 'center' },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: color.iconOff, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: color.ink, borderColor: color.ink },
  chip: {
    height: touch,
    minWidth: 64,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: color.ink, borderColor: color.ink },
  option: { borderWidth: 1, borderColor: color.line, borderRadius: radius.option, backgroundColor: color.surface },
  optionOn: { borderColor: color.ink, borderWidth: 2 },
  radioRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: space[4], minHeight: touch },
  ring: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingBottom: space[4] },
  stepButton: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
  callout: { flexDirection: 'row', gap: space[3], paddingVertical: space[3], paddingHorizontal: 14, borderRadius: radius.notice },
}));
