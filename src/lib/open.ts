import { Alert, Linking, Platform, Share } from "react-native";

export async function openUrl(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Couldn’t open link", url);
  }
}

export async function shareText(message: string, title?: string) {
  try {
    if (Platform.OS === "web") {
      const nav = (globalThis as { navigator?: Navigator }).navigator;
      if (nav?.share) await nav.share({ title, text: message });
      else await nav?.clipboard?.writeText(message);
      return;
    }
    await Share.share({ message, title });
  } catch {}
}
