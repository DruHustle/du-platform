import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Icon } from "./icons";
import { railPosition, railWidth } from "./railLayout";
import { roundButton } from "./roundButton";
import { colors, fonts } from "./theme";
import { useReducedMotion } from "./useMotionSettings";

const GAP = 16;
/** The page padding in ui.tsx. Cards slide out to the screen edge through it. */
const EDGE = 16;

/** The website's row of cards that slides sideways, with arrows for people who do not swipe. */
export function SwipeRail({ label, children }: React.PropsWithChildren<{ label: string }>) {
  const cards = React.Children.toArray(children);
  const reducedMotion = useReducedMotion();
  const rail = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const [current, setCurrent] = useState(0);
  const card = railWidth(width);
  const step = card + GAP;
  const fits = width > 0 && cards.length * step - GAP <= width;

  // A turned phone or resized window changes the card width. Keep the same card in view.
  const position = useRef(0);
  position.current = current;
  useEffect(() => {
    if (step > GAP) rail.current?.scrollTo({ x: position.current * step, animated: false });
  }, [step]);

  function show(index: number) {
    rail.current?.scrollTo({ x: index * step, animated: !reducedMotion });
    AccessibilityInfo.announceForAccessibility(`Item ${index + 1} of ${cards.length}`);
  }

  function arrow(index: number, icon: "previous" | "next", name: string) {
    const disabled = index < 0 || index >= cards.length;
    return <Pressable accessibilityRole="button" accessibilityLabel={`${name}: ${label}`} accessibilityState={{ disabled }}
      disabled={disabled} onPress={() => show(index)}
      style={({ pressed }) => [styles.arrow, disabled && styles.faded, pressed && styles.pressed]}>
      <Icon name={icon} size={20} />
    </Pressable>;
  }

  return <View style={styles.rail} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    {!fits && <View style={styles.controls}>
      <Text maxFontSizeMultiplier={2} style={styles.hint}>Swipe or use the arrows to explore</Text>
      <Text maxFontSizeMultiplier={2} style={styles.count} accessibilityLabel={`Item ${current + 1} of ${cards.length}`}>{current + 1} / {cards.length}</Text>
      {arrow(current - 1, "previous", "Previous")}
      {arrow(current + 1, "next", "Next")}
    </View>}
    {/* iPhone scrolls a page to its top when its top edge is tapped, but only if one scroll view on screen asks for that. */}
    <ScrollView ref={rail} horizontal scrollsToTop={false} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      decelerationRate="fast" snapToOffsets={cards.map((_, index) => index * step)} scrollEventThrottle={32}
      onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => setCurrent(
        railPosition(contentOffset.x, step, cards.length, contentSize.width - layoutMeasurement.width))}
      style={styles.track} contentContainerStyle={styles.cards}>
      {cards.map((child, index) => <View key={index} style={{ width: card || undefined }}>{child}</View>)}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  rail: { gap: 14 },
  controls: { flexDirection: "row", alignItems: "center", gap: 10 },
  hint: { flex: 1, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.text },
  count: { fontFamily: fonts.strong, fontSize: 13, lineHeight: 19, color: colors.title },
  arrow: { ...roundButton, backgroundColor: colors.card },
  faded: { opacity: 0.35 },
  pressed: { opacity: 0.7 },
  track: { marginHorizontal: -EDGE },
  cards: { gap: GAP, paddingHorizontal: EDGE },
});
