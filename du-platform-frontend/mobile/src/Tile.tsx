import React from "react";
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import { Icon, type IconName } from "./icons";
import { Shade } from "./Shade";
import { colors, fonts, highlight } from "./theme";

export function IconCircle({ name }: { name: IconName }) {
  return <View style={styles.circle}><Icon name={name} size={18} color={colors.goldText} /></View>;
}

/** The website's section tile: a photo, an icon with a title, a sentence and one gold link. */
export function Tile({ image, icon, title, text, action, onPress }: {
  image?: ImageSourcePropType;
  icon: IconName;
  title: string;
  text: string;
  action: string;
  onPress: () => void;
}) {
  return <View style={styles.tile}>
    {image && <View style={styles.frame}><View style={styles.photo}>
      <Image source={image} resizeMode="cover" fadeDuration={0} accessible={false} style={styles.image} />
      <Shade stops={[[0, 0], [0.6, 0], [1, 0.4]]} />
    </View></View>}
    <View style={styles.body}>
      <View style={styles.heading}>
        <IconCircle name={icon} />
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.text}>{text}</Text>
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
        <Text style={styles.linkText}>{action}</Text>
        <View style={styles.arrow}><Icon name="forward" color={colors.onGold} /></View>
      </Pressable>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  tile: { flexGrow: 1, backgroundColor: colors.card, borderColor: colors.edge, borderWidth: 1, borderRadius: 24, boxShadow: highlight },
  frame: { padding: 4 },
  photo: { width: "100%", borderRadius: 19, overflow: "hidden", aspectRatio: 1.6, backgroundColor: colors.tile },
  image: { width: "100%", height: "100%" },
  body: { flexGrow: 1, padding: 18, gap: 12 },
  heading: { flexDirection: "row", alignItems: "center", gap: 12 },
  circle: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: colors.tileEdge, backgroundColor: colors.tile },
  // Text here must be allowed to shrink: a row that is first laid out before its width is known keeps the one-line width.
  title: { flexGrow: 1, flexShrink: 1, fontFamily: fonts.title, fontSize: 19, lineHeight: 26, letterSpacing: -0.4, color: colors.title },
  text: { flexGrow: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: colors.text },
  link: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 14,
    borderTopWidth: 1, borderTopColor: colors.tileEdge },
  linkText: { flexGrow: 1, flexShrink: 1, fontFamily: fonts.strong, fontSize: 15, lineHeight: 21, color: colors.goldText },
  arrow: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  pressed: { opacity: 0.75 },
});
