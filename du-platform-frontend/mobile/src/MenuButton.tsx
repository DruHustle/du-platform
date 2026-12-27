import React, { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Icon, type IconName } from "./icons";
import { roundButton } from "./roundButton";
import { SlidePanel } from "./SlidePanel";
import { IconCircle } from "./Tile";
import { colors, fonts } from "./theme";

type Destination = { icon: IconName; title: string; text: string; screen: string; params?: object };

/** The sections that have no button in the tab bar. */
const destinations: Destination[] = [
  { icon: "search", title: "Search", text: "Products, destinations and information", screen: "Search" },
  { icon: "care", title: "Care", text: "Funeral cover and bringing a loved one home", screen: "Care" },
  { icon: "guides", title: "Business guides", text: "Research a project in Zimbabwe", screen: "External",
    params: { path: "/business-guides", title: "Business guides" } },
  { icon: "basket", title: "Basket", text: "Your saved products and requests", screen: "Cart" },
  { icon: "mail", title: "Contact and help", text: "Send the team a question", screen: "Contact" },
  { icon: "privacy", title: "Privacy Policy", text: "How we handle your personal data", screen: "External",
    params: { path: "/privacy-policy", title: "Privacy Policy" } },
];

export function MenuButton() {
  const navigation = useNavigation<any>();
  const [open, setOpen] = useState(false);
  const chosen = useRef<Destination | null>(null);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Open menu" accessibilityState={{ expanded: open }}
      onPress={() => setOpen(true)} hitSlop={6} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Icon name="menu" size={22} />
    </Pressable>
    <SlidePanel open={open} title="Menu" closeLabel="Close menu" onClose={() => setOpen(false)} onClosed={() => {
      const next = chosen.current;
      chosen.current = null;
      if (next) navigation.navigate(next.screen, next.params);
    }}>
      {destinations.map(destination => <Pressable key={destination.title} accessibilityRole="button"
        accessibilityLabel={destination.title} accessibilityHint={destination.text}
        onPress={() => { chosen.current = destination; setOpen(false); }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <IconCircle name={destination.icon} />
        <View style={styles.words}>
          <Text style={styles.title}>{destination.title}</Text>
          <Text style={styles.text}>{destination.text}</Text>
        </View>
        <Icon name="next" color={colors.muted} />
      </Pressable>)}
    </SlidePanel>
  </>;
}

const styles = StyleSheet.create({
  button: { ...roundButton, marginRight: 10 },
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 14, padding: 12, borderRadius: 16,
    borderWidth: 1, borderColor: colors.edge, backgroundColor: colors.raised },
  words: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.strong, fontSize: 16, lineHeight: 22, color: colors.title },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text },
  pressed: { opacity: 0.7 },
});
