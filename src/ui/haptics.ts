// v3 haptics (DESIGN_V3.md §8): a success pulse when an expense is saved and when a payment is recorded. There is no
// custom keypad (amounts use the system keyboard), so the "light tap on keypad keys" has nowhere to go yet.
// Web has no haptics, and a phone that can't vibrate must never turn a save into an error, so failures are ignored.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export function hapticSuccess() {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
