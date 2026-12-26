import React from "react";
import { Image, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { DarkTheme, type Theme } from "@react-navigation/native";
import type { BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import { Header, getHeaderTitle } from "@react-navigation/elements";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Glass } from "./Glass";
import { Icon, type IconName } from "./icons";
import { MenuButton } from "./MenuButton";
import { roundButton } from "./roundButton";
import { barsFloat } from "./ScreenFrame";
import { colors, fonts } from "./theme";

export const navigationTheme: Theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, primary: colors.gold, background: colors.page, card: colors.page, text: colors.title, border: colors.edge },
  fonts: {
    regular: { fontFamily: fonts.body, fontWeight: "400" }, medium: { fontFamily: fonts.strong, fontWeight: "400" },
    bold: { fontFamily: fonts.strong, fontWeight: "400" }, heavy: { fontFamily: fonts.title, fontWeight: "400" },
  },
};

const bar = {
  headerTransparent: barsFloat,
  headerShadowVisible: false,
  headerTintColor: colors.title,
  headerTitleStyle: { fontFamily: fonts.title, fontSize: 17 },
  // The bar has a fixed height. Every page repeats its title as a heading that does grow.
  headerTitleAllowFontScaling: false,
  headerBackground: () => <Glass style={styles.topBar} />,
};

/** The usual iPhone bar is lower than the round buttons, most of all sideways, and would cut them off. */
function Bar(props: React.ComponentProps<typeof Header>) {
  const { top } = useSafeAreaInsets();
  return <Header {...bar} {...props} headerStyle={Platform.OS === "ios" ? { height: top + 50 } : undefined} />;
}

function Brand() {
  return <View style={styles.brand}>
    <Image source={require("../assets/pictures/logo.webp")} fadeDuration={0} accessible={false} style={styles.logo} />
    <Text accessibilityRole="header" numberOfLines={1} allowFontScaling={false} style={styles.brandName}>Diaspora Unlocked</Text>
  </View>;
}
export const homeOptions: BottomTabNavigationOptions = { headerTitle: Brand };

const icons: Record<string, IconName> = { Home: "home", Shop: "shop", Travel: "travel", Assistant: "onesa", Account: "account" };

/**
 * The tab names grow with the phone's text size, but only as far as the longest one fits its fifth of the bar.
 * On iPhone they stay the same size: holding a tab shows it enlarged there.
 */
export function tabNameSize(width: number, fontScale: number) {
  return Platform.OS === "ios" ? 12 : Math.min(12 * fontScale, 16, (width / 5 - 10) / 4.3);
}

export function useTabOptions() {
  const { width, fontScale } = useWindowDimensions();
  const nameSize = tabNameSize(width, fontScale);
  return ({ route }: { route: { name: string } }): BottomTabNavigationOptions => ({
    headerTransparent: barsFloat,
    header: ({ options }) => <Bar {...options} title={getHeaderTitle(options, route.name)} />,
    headerRight: () => <MenuButton />,
    tabBarActiveTintColor: "#fdc700",
    tabBarInactiveTintColor: colors.text,
    tabBarAllowFontScaling: false,
    tabBarLabelStyle: { fontFamily: fonts.strong, fontSize: nameSize },
    tabBarStyle: [styles.tabBar, barsFloat && styles.floating],
    tabBarBackground: () => <Glass style={styles.bottomBar} />,
    tabBarIcon: ({ color }) => <Icon name={icons[route.name]} size={22} color={color} />,
  });
}

export const stackOptions: NativeStackNavigationOptions = {
  headerTransparent: barsFloat,
  header: ({ options, route, back, navigation }) => <Bar title={getHeaderTitle(options, route.name)}
    headerLeft={back && (() => <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={6}
      onPress={navigation.goBack} style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
      <Icon name="previous" size={22} />
    </Pressable>)} />,
};

const styles = StyleSheet.create({
  topBar: { flex: 1, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(255,255,255,0.22)" },
  bottomBar: { flex: 1, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(255,255,255,0.22)" },
  tabBar: { backgroundColor: "transparent", borderTopWidth: 0, elevation: 0 },
  floating: { position: "absolute" },
  brand: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  logo: { width: 30, height: 30 },
  brandName: { flexShrink: 1, fontFamily: fonts.title, fontSize: 17, color: colors.title },
  back: { ...roundButton, marginLeft: 10 },
  pressed: { opacity: 0.7 },
});
