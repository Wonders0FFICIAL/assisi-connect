import { useSession } from "../store/session";
import { createHttpApi } from "./http";
import { mockApi } from "./mock";
import type { Api } from "./types";

const url = process.env.EXPO_PUBLIC_API_URL;
export const usingMock = !url;
export const api: Api = url ? createHttpApi(url, () => useSession.getState().token, () => useSession.getState().signOut()) : mockApi;
export * from "./types";
