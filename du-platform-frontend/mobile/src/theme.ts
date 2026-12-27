/** The website's navy, glass and gold. Text on gold is always dark. */
export const colors = {
  page: "#020618",
  field: "#0b1322",
  tile: "#1e293b",
  tileEdge: "#334155",
  card: "rgba(15,23,43,0.78)",
  edge: "rgba(255,255,255,0.14)",
  raised: "rgba(255,255,255,0.07)",
  control: "#7f8ea3",
  gold: "#fac547",
  goldText: "#facc15",
  goldTint: "rgba(250,197,71,0.12)",
  goldEdge: "rgba(250,197,71,0.42)",
  onGold: "#0f172a",
  title: "#f8fafc",
  text: "#cbd5e1",
  muted: "#94a3b8",
  error: "#ffccd3",
  errorTint: "rgba(251,113,133,0.12)",
  errorEdge: "#fb7185",
  noticeTint: "rgba(255,210,48,0.07)",
  noticeEdge: "rgba(255,210,48,0.32)",
  picture: "#f1f2ef",
} as const;

/**
 * Family names given to useFonts in App.tsx. Each is one weight. Leave fontWeight out where they are used:
 * from 700 upwards Android would look for a separate bold file and fall back to the system font.
 */
export const fonts = { title: "Montserrat-Bold", body: "Inter-Regular", strong: "Inter-SemiBold" } as const;

export const highlight = "inset 0 1px 0 rgba(255,255,255,0.10)";
