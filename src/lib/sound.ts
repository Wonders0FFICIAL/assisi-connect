import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { useSession } from "../store/session";

const FILES = {
  tick: require("../../assets/sounds/tick.wav"),
  pop: require("../../assets/sounds/pop.wav"),
  success: require("../../assets/sounds/success.wav"),
  error: require("../../assets/sounds/error.wav"),
  whoosh: require("../../assets/sounds/whoosh.wav"),
} as const;
export type SoundName = keyof typeof FILES;

const players: Partial<Record<SoundName, AudioPlayer>> = {};
let ready = false;

/** Short UI sounds for key moments (bookmark, success, error…). Respects the Sounds switch in Profile and never throws. */
export function play(name: SoundName) {
  try {
    if (!useSession.getState().soundOn) return;
    if (!ready) {
      ready = true;
      // Mix with the user's music/podcast instead of interrupting it; stay silent in iOS silent mode.
      setAudioModeAsync({ playsInSilentMode: false, interruptionMode: "mixWithOthers", shouldPlayInBackground: false }).catch(() => {});
    }
    const p = (players[name] ??= createAudioPlayer(FILES[name]));
    p.volume = name === "tick" ? 0.5 : 0.8;
    p.seekTo(0).catch(() => {});
    p.play();
  } catch { /* sound is a nicety, never a crash */ }
}
