import { useEffect, useState } from "react";
import { AccessibilityInfo, Platform } from "react-native";

function useSetting(event: "reduceMotionChanged" | "reduceTransparencyChanged", read: () => Promise<boolean>) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    void read().then(value => { if (active) setEnabled(value); }).catch(() => {});
    const change = AccessibilityInfo.addEventListener(event, setEnabled);
    return () => { active = false; change.remove(); };
  }, [event, read]);
  return enabled;
}

const readMotion = () => AccessibilityInfo.isReduceMotionEnabled();
const readTransparency = () => Platform.OS === "ios" ? AccessibilityInfo.isReduceTransparencyEnabled() : Promise.resolve(false);

export const useReducedMotion = () => useSetting("reduceMotionChanged", readMotion);
export const useReducedTransparency = () => useSetting("reduceTransparencyChanged", readTransparency);
