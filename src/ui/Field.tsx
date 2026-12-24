import { TextInput, View, type TextInputProps } from "react-native";
import { colors, fonts, radius } from "../theme";
import { T } from "./primitives";

export function Field({ label, error, style, ...p }: TextInputProps & { label: string; error?: string | null }) {
  return (
    <View style={{ gap: 6 }}>
      <T v="label">{label}</T>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.inkFaint} {...p}
        style={[{ minHeight: p.multiline ? 80 : 48, textAlignVertical: p.multiline ? "top" : "center", paddingHorizontal: 14, paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: error ? colors.terracotta : colors.line, fontFamily: fonts.medium, fontSize: 14.5, color: colors.ink }, style]} />
      {error ? <T v="small" style={{ color: colors.terracotta }}>{error}</T> : null}
    </View>
  );
}
