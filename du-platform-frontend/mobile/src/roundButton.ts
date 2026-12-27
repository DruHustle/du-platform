import { Platform } from "react-native";
import { colors } from "./theme";

/** The smallest touch size each platform asks for. */
const size = Platform.OS === "android" ? 48 : 44;

/** Shape shared by the round icon buttons: menu, back, close and the arrows of a sliding row. */
export const roundButton = { width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center",
  borderWidth: 1, borderColor: colors.edge, backgroundColor: colors.raised } as const;
