import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { BarInsets } from "./bars";
import { Glass } from "./Glass";
import { Icon, type IconName } from "./icons";
import { keyboardBottomInset } from "./keyboardLayout";
import { colors, fonts, highlight } from "./theme";

let pages = 0;

/**
 * A page. `hero` runs edge to edge under the top bar and gets the bar's height to keep its text clear of it.
 * `pinned` floats under the top bar. It must not move the page, or a field just scrolled clear of the keyboard slides behind it.
 */
export function Screen({ children, hero, pinned }: React.PropsWithChildren<{
  hero?: (topBar: number) => React.ReactNode;
  pinned?: React.ReactNode;
}>) {
  const insets = useSafeAreaInsets();
  const bars = useContext(BarInsets);
  // React Native 0.86 reuses the native scroll view of a page that has gone. It clears the inset but still remembers its
  // value, and would skip an equal one. Then the tab bar covers the last buttons. A tiny difference makes it apply.
  const [nudge] = useState(() => (++pages % 1000) / 10000);
  const viewport = useRef<View>(null);
  const measurement = useRef(0);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const adjustForKeyboard = useCallback(() => {
    if (Platform.OS !== "android") return;
    const generation = ++measurement.current;
    const keyboardTop = Keyboard.metrics()?.screenY;
    if (keyboardTop === undefined) {
      setKeyboardInset(0);
      return;
    }
    viewport.current?.measureInWindow((_x, y, _width, height) => {
      if (generation === measurement.current) {
        setKeyboardInset(keyboardBottomInset({ y, height }, keyboardTop));
      }
    });
  }, []);
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const show = Keyboard.addListener("keyboardDidShow", adjustForKeyboard);
    const hide = Keyboard.addListener("keyboardDidHide", adjustForKeyboard);
    return () => {
      ++measurement.current;
      show.remove();
      hide.remove();
    };
  }, [adjustForKeyboard]);

  return <SafeAreaView edges={["left", "right"]} style={styles.flex}>
    <View ref={viewport} collapsable={false} onLayout={adjustForKeyboard}
      style={[styles.flex, Platform.OS === "android" && { paddingBottom: keyboardInset }]}>
      <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "none"}
        automaticallyAdjustKeyboardInsets indicatorStyle="white"
        scrollIndicatorInsets={{ top: bars.top, bottom: bars.bottom }}
        // The tab bar counts as an inset, so that iPhone scrolls a control clear of it and not just behind it.
        contentInset={{ bottom: bars.bottom && bars.bottom + nudge }}
        contentContainerStyle={{ paddingBottom: bars.bottom ? 24 : Math.max(36, insets.bottom + 16) }}>
        {hero?.(bars.top)}
        <View style={[styles.content, { paddingTop: hero ? 28 : bars.top + 20 }]}>{children}</View>
      </ScrollView>
      {!!pinned && <Glass style={[styles.pinned, { paddingTop: bars.top + 8 }]}>{pinned}</Glass>}
    </View>
  </SafeAreaView>;
}
/** Headings inside a card are smaller than the title of the page. A page title starts large, so it grows less than the text below it. */
const InCard = createContext(false);
export function Heading({children}: React.PropsWithChildren) {
  const inCard = useContext(InCard);
  return <Text accessibilityRole="header" maxFontSizeMultiplier={inCard ? 2 : 1.6} style={inCard ? styles.cardHeading : styles.heading}>{children}</Text>;
}
export function Copy({children}: React.PropsWithChildren) { return <Text style={styles.copy}>{children}</Text>; }
export function Card({children, bubble}: React.PropsWithChildren<{bubble?: "sent" | "received"}>) {
  return <InCard.Provider value={true}><View style={[styles.card, bubble && styles[bubble]]}>{children}</View></InCard.Provider>;
}
export function Action({title, onPress, disabled = false, secondary = false, selected, expanded, accessibilityLabel, icon}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  selected?: boolean;
  expanded?: boolean;
  accessibilityLabel?: string;
  icon?: IconName;
}) {
  // The label takes all the free width. In a box as narrow as its own text, Android 15 and later can move the last word
  // to a second line that nobody sees: it needs a little more room to draw letters than React Native measures for them.
  const label = <Text style={[styles.buttonText, secondary && styles.secondaryText, icon && styles.iconText]}>{title}</Text>;
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{disabled, selected, expanded}} disabled={disabled} onPress={onPress} style={({pressed}) => [styles.button, secondary && styles.secondary, disabled && styles.disabled, pressed && styles.pressed]}>
    {icon ? <View style={styles.buttonRow}><View style={styles.buttonIcon}><Icon name={icon} size={18} color={secondary ? colors.goldText : colors.onGold} /></View>{label}</View> : label}
  </Pressable>;
}
export function Field({label, onFocus, onBlur, ...props}: TextInputProps & {label: string}) {
  const [focused, setFocused] = useState(false);
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} placeholderTextColor={colors.muted}
    // Android paints the selection as a solid block behind the text, so it has to be see-through there.
    selectionColor={Platform.OS === "android" ? "rgba(250,197,71,0.35)" : colors.gold} cursorColor={colors.gold} selectionHandleColor={colors.gold} keyboardAppearance="dark" {...props}
    onFocus={event => { setFocused(true); onFocus?.(event); }} onBlur={event => { setFocused(false); onBlur?.(event); }}
    style={[styles.input, focused && styles.focused, props.editable === false && styles.locked, props.multiline && styles.multiline, props.style]} /></View>;
}
export function Message({message, error = false}: {message: string; error?: boolean}) { return <Text accessibilityRole={error ? "alert" : "text"} style={[styles.message, error && styles.error]}>{message}</Text>; }
export function Loading({label = "Loading…"}: {label?: string}) { return <View style={styles.loading}><ActivityIndicator color={colors.gold} /><Text style={[styles.copy, styles.loadingText]}>{label}</Text></View>; }
export const styles = StyleSheet.create({
  flex: {flex: 1}, content: {width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 16, gap: 16},
  pinned: {position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 16, paddingBottom: 8},
  heading: {fontFamily: fonts.title, fontSize: 28, lineHeight: 35, letterSpacing: -0.6, color: colors.title},
  cardHeading: {fontFamily: fonts.title, fontSize: 19, lineHeight: 26, letterSpacing: -0.3, color: colors.title},
  copy: {fontFamily: fonts.body, fontSize: 16, lineHeight: 25, color: colors.text},
  card: {backgroundColor: colors.card, borderColor: colors.edge, borderWidth: 1, borderRadius: 24, padding: 18, gap: 12, boxShadow: highlight},
  sent: {marginLeft: 36, borderBottomRightRadius: 6}, received: {marginRight: 20, borderBottomLeftRadius: 6, backgroundColor: colors.goldTint, borderColor: colors.goldEdge},
  button: {minHeight: 48, borderRadius: 12, backgroundColor: colors.gold, borderWidth: 1, borderColor: colors.gold, justifyContent: "center", paddingHorizontal: 16, paddingVertical: 10},
  // Icon and label each take half the free width, which keeps the pair in the middle.
  buttonRow: {flexDirection: "row", alignItems: "center", gap: 8}, buttonIcon: {flexGrow: 1, alignItems: "flex-end"}, iconText: {flexGrow: 1, textAlign: "left"},
  buttonText: {fontFamily: fonts.strong, fontSize: 16, lineHeight: 21, color: colors.onGold, textAlign: "center", flexShrink: 1},
  secondary: {backgroundColor: colors.raised, borderColor: colors.control}, secondaryText: {color: colors.title}, disabled: {opacity: 0.5}, pressed: {opacity: 0.75},
  field: {gap: 7}, label: {fontFamily: fonts.strong, fontSize: 15, lineHeight: 21, color: colors.text},
  input: {minHeight: 48, borderWidth: 1, borderColor: colors.control, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontFamily: fonts.body, fontSize: 16, color: colors.title, backgroundColor: colors.field},
  focused: {borderColor: colors.gold}, locked: {opacity: 0.7}, multiline: {minHeight: 120, textAlignVertical: "top"},
  message: {fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.title, backgroundColor: colors.noticeTint, borderWidth: 1, borderColor: colors.noticeEdge, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, overflow: "hidden"},
  error: {color: colors.error, backgroundColor: colors.errorTint, borderColor: colors.errorEdge}, loading: {flexDirection: "row", alignItems: "center", gap: 10}, loadingText: {flexGrow: 1, flexShrink: 1},
});
