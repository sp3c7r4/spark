jest.mock("@react-native-async-storage/async-storage", () =>
	require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

/* @info - jest-expo stubs native modules, so randomUUID would return undefined. Use Node's real one in tests. */
jest.mock("expo-crypto", () => ({
	randomUUID: () => require("node:crypto").randomUUID(),
}));

/* @info - In-memory stand-in for the platform secure store. */
jest.mock("expo-secure-store", () => {
	const data = new Map<string, string>();
	return {
		getItemAsync: async (k: string) => data.get(k) ?? null,
		setItemAsync: async (k: string, v: string) => void data.set(k, v),
		deleteItemAsync: async (k: string) => void data.delete(k),
	};
});

jest.mock("@react-native-community/netinfo", () =>
	require("@react-native-community/netinfo/jest/netinfo-mock.js"),
);

jest.mock(
	"react-native-safe-area-context",
	() => require("react-native-safe-area-context/jest/mock").default,
);
