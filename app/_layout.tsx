import { Fraunces_600SemiBold, Fraunces_700Bold } from "@expo-google-fonts/fraunces";
import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold, useFonts } from "@expo-google-fonts/manrope";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NavigationBar } from "expo-navigation-bar";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAutoUpdate } from "../src/lib/updates";
import { useSession } from "../src/store/session";
import { colors } from "../src/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Fraunces_600SemiBold, Fraunces_700Bold, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold });
  const hydrated = useSession((s) => s.hydrated);
  const signedIn = useSession((s) => !!s.token);
  const accountKey = useSession((s) => s.parent?.phone ?? "");
  const ready = fontsLoaded && hydrated;
  useAutoUpdate();

  // Cached query data is per account: drop it on sign-out or when a different number signs in.
  useEffect(() => { queryClient.clear(); }, [accountKey]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        {/* Android: hide the system buttons bar; swiping up from the bottom edge shows it again for a moment */}
        {Platform.OS === "android" && <NavigationBar hidden />}
        {/* On web/tablet the app is a centred phone-width column */}
        <View style={{ flex: 1, backgroundColor: Platform.OS === "web" ? colors.desk : colors.bg, alignItems: "center" }}>
          <View style={{ flex: 1, width: "100%", maxWidth: 480, backgroundColor: colors.bg }}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: "slide_from_right" }}>
              <Stack.Protected guard={signedIn}>
                <Stack.Screen name="(app)" options={{ animation: "none" }} />
              </Stack.Protected>
              <Stack.Protected guard={!signedIn}>
                <Stack.Screen name="login" options={{ animation: "fade" }} />
              </Stack.Protected>
            </Stack>
          </View>
        </View>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
