import React, { useContext, useMemo } from "react";
import { Image, Platform, StyleSheet, View } from "react-native";
import { HeaderHeightContext } from "@react-navigation/elements";
import { BottomTabBarHeightContext } from "@react-navigation/bottom-tabs";
import { BarInsets } from "./bars";
import { colors } from "./theme";

/** On iPhone the page scrolls behind the glass bars. On Android it ends at their edges. */
export const barsFloat = Platform.OS === "ios";

/** Draws the darkened Victoria Falls picture behind a screen and tells the screen how tall the bars are. */
export function ScreenFrame({ children }: React.PropsWithChildren) {
  const header = useContext(HeaderHeightContext) ?? 0;
  const tabs = useContext(BottomTabBarHeightContext) ?? 0;
  const bars = useMemo(() => barsFloat ? { top: header, bottom: tabs } : { top: 0, bottom: 0 }, [header, tabs]);
  return <View style={styles.frame}>
    <Image source={require("../assets/pictures/backdrop.webp")} resizeMode="cover" fadeDuration={0}
      accessible={false} accessibilityElementsHidden importantForAccessibility="no" style={styles.picture} />
    <BarInsets.Provider value={bars}>{children}</BarInsets.Provider>
  </View>;
}

const styles = StyleSheet.create({
  frame: { flex: 1, backgroundColor: colors.page },
  picture: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
});
