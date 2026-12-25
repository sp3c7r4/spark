import * as SecureStore from "expo-secure-store";

/* @info - The session token lives in the platform secure store only, never in AsyncStorage or a Zustand store. */
const KEY = "spark.session.token";

export const getToken = () => SecureStore.getItemAsync(KEY);
export const setToken = (token: string) => SecureStore.setItemAsync(KEY, token);
export const clearToken = () => SecureStore.deleteItemAsync(KEY);

/* @info - The first name is kept beside the token so Log in can greet the user. It is deleted with the token. */
const NAME_KEY = "spark.session.name";

export const getName = () => SecureStore.getItemAsync(NAME_KEY);
export const setName = (name: string) =>
	SecureStore.setItemAsync(NAME_KEY, name);
export const clearName = () => SecureStore.deleteItemAsync(NAME_KEY);
