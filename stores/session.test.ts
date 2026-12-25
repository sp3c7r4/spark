import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import {
	reportUnauthorized,
	resetUnauthorized,
} from "../services/api/unauthorized";
import { getName, getToken } from "../services/auth-storage";
import { useSession } from "./session";
import { useSettings } from "./settings";

const profile = {
	firstName: "Satar",
	lastName: "Sarafa",
	phone: "08035550142",
	accountState: "active" as const,
};

beforeEach(async () => {
	await AsyncStorage.clear();
	await SecureStore.deleteItemAsync("spark.session.token");
	await SecureStore.deleteItemAsync("spark.session.name");
	useSession.setState(useSession.getInitialState());
	resetUnauthorized();
});

describe("session store", () => {
	it("starts signed out when no token is stored", async () => {
		await useSession.getState().restore();
		expect(useSession.getState().status).toBe("signed-out");
	});
	it("asks the user to unlock when a token is stored", async () => {
		await SecureStore.setItemAsync("spark.session.token", "token-123");
		await useSession.getState().restore();
		expect(useSession.getState().status).toBe("locked");
	});
	it("keeps the token in secure storage only", async () => {
		await useSession.getState().signIn(profile, "token-abc");
		expect(await getToken()).toBe("token-abc");
		const keys = await AsyncStorage.getAllKeys();
		for (const key of keys) {
			expect(await AsyncStorage.getItem(key)).not.toContain("token-abc");
		}
		expect(JSON.stringify(useSession.getState())).not.toContain("token-abc");
	});
	it("holds no PIN, OTP or BVN field", () => {
		const fields = Object.keys(useSession.getState()).join(" ").toLowerCase();
		expect(fields).not.toMatch(/pin|otp|bvn/);
	});
	it("clears user data and the token on logout but keeps the theme", async () => {
		useSettings.getState().setThemeMode("dark");
		await useSession.getState().signIn(profile, "token-abc");
		await useSession.getState().signOut("user");
		expect(useSession.getState()).toMatchObject({
			status: "signed-out",
			profile: null,
		});
		expect(await getToken()).toBeNull();
		expect(useSettings.getState().themeMode).toBe("dark");
	});
	it("remembers the first name for Log in, in secure storage", async () => {
		await useSession.getState().signIn(profile, "token-abc");
		expect(await getName()).toBe("Satar");
		const keys = await AsyncStorage.getAllKeys();
		for (const key of keys) {
			expect(await AsyncStorage.getItem(key)).not.toContain("Satar");
		}
		useSession.setState(useSession.getInitialState());
		await useSession.getState().restore();
		expect(useSession.getState()).toMatchObject({
			status: "locked",
			firstName: "Satar",
		});
	});
	it("forgets the name on Log out", async () => {
		await useSession.getState().signIn(profile, "token-abc");
		await useSession.getState().signOut("user");
		expect(await getName()).toBeNull();
		expect(useSession.getState().firstName).toBeNull();
	});
	it("locks on inactivity: user data goes, token and name stay", async () => {
		await useSession.getState().signIn(profile, "token-abc");
		await useSession.getState().signOut("inactivity");
		expect(useSession.getState()).toMatchObject({
			status: "locked",
			profile: null,
			firstName: "Satar",
			notice: "inactivity",
		});
		expect(await getToken()).toBe("token-abc");
		expect(await getName()).toBe("Satar");
	});
	it("locks the session when the API reports unauthorized", async () => {
		await useSession.getState().signIn(profile, "t");
		useSession.getState().listenForUnauthorized();
		reportUnauthorized();
		reportUnauthorized();
		await new Promise((r) => setTimeout(r, 0));
		expect(useSession.getState().status).toBe("locked");
		expect(useSession.getState().notice).toBe("unauthorized");
	});
});
