import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

// SecureStore on the phone. Plain localStorage on web, which is only used for the screenshot preview.
const web = Platform.OS === "web";
export const getItem = async (k: string) => (web ? globalThis.localStorage?.getItem(k) ?? null : SecureStore.getItemAsync(k));
export const setItem = async (k: string, v: string) => { if (web) globalThis.localStorage?.setItem(k, v); else await SecureStore.setItemAsync(k, v); };
export const delItem = async (k: string) => { if (web) globalThis.localStorage?.removeItem(k); else await SecureStore.deleteItemAsync(k); };
