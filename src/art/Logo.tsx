import { Image, ImageStyle, StyleProp } from "react-native";

/** Assisi emblem (gold flame-in-V), transparent PNG derived from the supplied logo. */
export function Logo({ size = 40, style, tint }: { size?: number; style?: StyleProp<ImageStyle>; tint?: string }) {
  return (
    <Image
      source={require("../../assets/logo-mark.png")}
      accessibilityLabel="Assisi Vidyaniketan"
      style={[{ width: size, height: size, resizeMode: "contain" }, tint ? { tintColor: tint } : null, style]}
    />
  );
}
