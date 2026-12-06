import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
import * as Haptics from "expo-haptics";

/** True when Android "remove animations" is on. Then: no word reveal, no aurora breath, no shimmer. */
export function useReduceMotion() {
  const [rm, setRm] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => live && setRm(!!v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (v) => setRm(!!v));
    return () => { live = false; sub.remove(); };
  }, []);
  return rm;
}

export const hLight = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
export const hSuccess = () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };
export const hWarn = () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}); };
