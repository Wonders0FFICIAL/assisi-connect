import { Stack } from "expo-router";
import { colors } from "../../src/theme";
import { SelectionSync } from "../../src/ui/SelectionSync";

/** Everything behind login. */
export default function AppLayout() {
  return (
    <>
      <SelectionSync />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: "slide_from_right" }}><Stack.Screen name="(tabs)" options={{ animation: "none" }} /></Stack>
    </>
  );
}
