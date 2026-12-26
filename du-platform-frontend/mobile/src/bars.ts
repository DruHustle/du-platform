import { createContext } from "react";

/** Height of the glass bars that a screen scrolls behind. Zero where the bars take up their own space. */
export const BarInsets = createContext({ top: 0, bottom: 0 });
