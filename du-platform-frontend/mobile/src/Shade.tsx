import React from "react";
import { StyleSheet, View } from "react-native";

/** Darkens a photo from top to bottom so that white text over it stays readable. */
export function Shade({ stops }: { stops: readonly (readonly [offset: number, opacity: number])[] }) {
  // Not an SVG gradient: on iPhone that one goes blank when larger text makes its photo taller.
  const colors = stops.map(([offset, opacity]) => `rgba(2,6,24,${opacity}) ${offset * 100}%`).join(", ");
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { experimental_backgroundImage: `linear-gradient(to bottom, ${colors})` }]} />;
}
