import React from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { useReducedTransparency } from "./useMotionSettings";

/**
 * Frosted navy glass for the bars and the slide-up panels. Cards use a plain translucent colour instead,
 * because many live blurs on one page slow down older phones. Android shows tinted glass without blur.
 * Full strength on purpose: the installed-app tests can only show the blur at full strength.
 */
export function Glass({ style, children }: React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const solid = useReducedTransparency();
  if (Platform.OS !== "ios" || solid) return <View style={[solid ? styles.solid : styles.tinted, style]}>{children}</View>;
  return <BlurView tint="dark" intensity={100} style={[styles.frosted, style]}>
    <View pointerEvents="none" style={styles.shade} />
    {children}
  </BlurView>;
}

const styles = StyleSheet.create({
  frosted: { overflow: "hidden" },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(9,19,46,0.5)" },
  tinted: { overflow: "hidden", backgroundColor: "rgba(11,19,38,0.96)" },
  solid: { overflow: "hidden", backgroundColor: "#0b1326" },
});
