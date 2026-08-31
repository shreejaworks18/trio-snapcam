import * as Haptics from 'expo-haptics';

export type HapticType = 'tap' | 'place' | 'success';

export async function triggerHaptic(type: HapticType): Promise<void> {
  switch (type) {
    case 'tap':
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      break;
    case 'place':
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      break;
    case 'success':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      break;
  }
}
