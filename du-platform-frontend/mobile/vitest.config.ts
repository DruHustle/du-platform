import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const stub = (name: string) => fileURLToPath(new URL(`./tests/stubs/${name}`, import.meta.url));

export default defineConfig({
  resolve: {
    // These packages load native code, which only exists inside the installed app.
    alias: { "expo-blur": stub("expo-blur.ts"), "react-native-svg": stub("react-native-svg.ts") },
  },
});
