import React from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";

/** Two buttons side by side, or one below the other when larger text would split a word in half the width. */
export function ButtonPair({ children }: React.PropsWithChildren) {
  const { fontScale } = useWindowDimensions();
  return <View style={styles.pair}>
    {React.Children.map(children, button => <View style={[styles.half, { flexBasis: 140 * fontScale }]}>{button}</View>)}
  </View>;
}

const styles = StyleSheet.create({
  pair: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  half: { flexGrow: 1, flexShrink: 1 },
});
