import * as SecureStore from "expo-secure-store";

/* @info - The session token lives in the platform secure store only, never in AsyncStorage or a Zustand store. */
const KEY = "spark.session.token";

export const getToken = () => SecureStore.getItemAsync(KEY);
export const setToken = (token: string) => SecureStore.setItemAsync(KEY, token);
export const clearToken = () => SecureStore.deleteItemAsync(KEY);
