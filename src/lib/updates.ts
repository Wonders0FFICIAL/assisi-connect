import * as Updates from "expo-updates";
import { useEffect } from "react";
import { AppState } from "react-native";

/**
 * The number people see in About. Raise it with every change that is pushed so a phone can be checked at a glance.
 * It is only a label. Which code runs is decided by the update the phone has downloaded.
 */
export const APP_BUILD = "1.0.06";

/** Short text for About: which published update this phone is running. */
export function updateLabel(): string {
  if (__DEV__ || !Updates.isEnabled) return "Development build";
  if (Updates.isEmbeddedLaunch || !Updates.updateId) return "Update: installed version";
  return `Update ${Updates.updateId.slice(0, 8)}`;
}

let busy = false;
let lastCheck = 0;

/** Looks for a new published update, downloads it and restarts the app on it. */
export async function applyUpdateIfAny() {
  if (__DEV__ || !Updates.isEnabled || busy || Date.now() - lastCheck < 30_000) return;
  busy = true; lastCheck = Date.now();
  try {
    const found = await Updates.checkForUpdateAsync();
    if (found.isAvailable) {
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    }
  } catch {
    /* offline or server asleep: try again next time the app opens */
  } finally {
    busy = false;
  }
}

/** Check when the app opens and every time it comes back to the front. */
export function useAutoUpdate() {
  useEffect(() => {
    applyUpdateIfAny();
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") applyUpdateIfAny(); });
    return () => sub.remove();
  }, []);
}
