import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Glass } from "./Glass";
import { Icon } from "./icons";
import { roundButton } from "./roundButton";
import { colors, fonts, highlight } from "./theme";
import { useReducedMotion } from "./useMotionSettings";

/** All four corners are round and the lower two hang below the screen: iPhone drops the blur when only some are round. */
const RADIUS = 28;

type PanelProps = React.PropsWithChildren<{
  title: string;
  /** Names the round button at the top. Avoid "Done", which phone keyboards also use. */
  closeLabel: string;
  onClose: () => void;
}>;

/** A glass panel that slides up over the page. Nothing is drawn while it is closed. */
export function SlidePanel({ open, onClosed, ...panel }: PanelProps & { open: boolean; onClosed?: () => void }) {
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  if (!shown) return null;
  return <PanelWindow {...panel} open={open} onClosed={() => { setShown(false); onClosed?.(); }} />;
}

function PanelWindow({ open, title, closeLabel, onClose, onClosed, children }: PanelProps & { open: boolean; onClosed: () => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const slide = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;
  const latest = useRef({ onClose, onClosed });
  latest.current = { onClose, onClosed };

  useEffect(() => {
    const animation = Animated.timing(slide, {
      toValue: open ? 1 : 0, duration: reducedMotion ? 0 : open ? 260 : 200,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic), useNativeDriver: true,
    });
    animation.start(({ finished }) => { if (finished && !open) latest.current.onClosed(); });
    return () => animation.stop();
  }, [open, reducedMotion, slide]);

  // Only the top of the panel can be dragged, so scrolling its contents never closes it by accident.
  const grip = useRef(PanResponder.create({
    // Taken at the first touch: Modal claims every touch that nothing else has, and then no drag would arrive here.
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_event, move) => move.dy > 6 && move.dy > Math.abs(move.dx),
    onPanResponderMove: (_event, move) => drag.setValue(Math.max(0, move.dy)),
    onPanResponderRelease: (_event, move) => {
      if (move.dy > 90 || move.vy > 0.9) latest.current.onClose();
      else Animated.spring(drag, { toValue: 0, bounciness: 0, useNativeDriver: true }).start();
    },
    onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, bounciness: 0, useNativeDriver: true }).start(),
  })).current;

  return <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent
    supportedOrientations={["portrait", "portrait-upside-down", "landscape", "landscape-left", "landscape-right"]}
    onRequestClose={onClose}>
    <View style={styles.window} accessibilityViewIsModal onAccessibilityEscape={onClose}>
      <Animated.View style={[styles.scrim, { opacity: slide }]}>
        <Pressable accessible={false} importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.place, { maxHeight: height * 0.88, transform: [
        { translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }, { translateY: drag },
      ] }]}>
        <Glass style={styles.panel}>
          <View {...grip.panHandlers}>
            <View style={styles.handle} />
            <View style={styles.top}>
              <Text accessibilityRole="header" style={styles.title}>{title}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose}
                style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
                <Icon name="close" />
              </Pressable>
            </View>
          </View>
          <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.content, { paddingBottom: Math.max(24, insets.bottom + 12) + RADIUS }]}>
            {children}
          </ScrollView>
        </Glass>
      </Animated.View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  window: { flex: 1, justifyContent: "flex-end" },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(2,6,24,0.62)" },
  place: { width: "100%", maxWidth: 640, alignSelf: "center" },
  panel: { flexShrink: 1, borderRadius: RADIUS, marginBottom: -RADIUS, borderWidth: 1, borderColor: colors.goldEdge, boxShadow: highlight },
  handle: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, marginTop: 10, backgroundColor: "rgba(255,255,255,0.38)" },
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 20, paddingRight: 12, paddingTop: 6, paddingBottom: 8 },
  title: { flex: 1, fontFamily: fonts.title, fontSize: 21, lineHeight: 28, color: colors.title },
  close: roundButton,
  pressed: { opacity: 0.7 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 14, paddingHorizontal: 20, paddingTop: 6 },
});
