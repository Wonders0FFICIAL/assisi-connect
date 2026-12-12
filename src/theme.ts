/**
 * Assisi Connect design tokens — "warm parchment".
 * Light, warm, calm. Serif (Fraunces) for voice, Manrope for UI.
 */
export const colors = {
  bg: "#FBF6EE",
  surface: "#FFFFFF",
  surfaceAlt: "#F5EDE0",
  line: "#EDE2D1",
  ink: "#2B2019",
  inkSoft: "#6E5F52",
  inkFaint: "#A39382",

  gold: "#C98A1B",
  goldDeep: "#8F5E0C",
  goldSoft: "#F8E8C6",
  goldBright: "#EDB84E",

  terracotta: "#C8573A",
  terracottaSoft: "#FBE4DA",
  sage: "#5E8A5A",
  sageSoft: "#E3EFDD",
  sky: "#4C7FB5",
  skySoft: "#E1ECF7",
  plum: "#8A4F7D",
  plumSoft: "#F2E3EF",
  rose: "#C65B72",
  roseSoft: "#F9E1E6",

  white: "#FFFFFF",
  desk: "#EFE6D8",
} as const;

export const fonts = {
  display: "Fraunces_600SemiBold",
  displayBold: "Fraunces_700Bold",
  regular: "Manrope_400Regular",
  medium: "Manrope_500Medium",
  semibold: "Manrope_600SemiBold",
  bold: "Manrope_700Bold",
  extrabold: "Manrope_800ExtraBold",
} as const;

export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

export const shadow = {
  card: {
    shadowColor: "#6B4A12",
    shadowOpacity: 0.09,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  float: {
    shadowColor: "#4A3208",
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
} as const;

/** Colour pairs (tile bg / glyph) used by module tiles and categories. */
export const tones = {
  gold: { bg: colors.goldSoft, fg: colors.goldDeep },
  terracotta: { bg: colors.terracottaSoft, fg: colors.terracotta },
  sage: { bg: colors.sageSoft, fg: colors.sage },
  sky: { bg: colors.skySoft, fg: colors.sky },
  plum: { bg: colors.plumSoft, fg: colors.plum },
  rose: { bg: colors.roseSoft, fg: colors.rose },
} as const;
export type Tone = keyof typeof tones;
