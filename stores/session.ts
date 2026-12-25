import { create } from "zustand";
import type { Profile } from "../services/api/types";
import {
	onUnauthorized,
	resetUnauthorized,
} from "../services/api/unauthorized";
import { clearToken, getToken, setToken } from "../services/auth-storage";

export type SessionStatus = "signed-out" | "locked" | "signed-in";
export type EndReason = "user" | "inactivity" | "unauthorized";

type SessionState = {
	status: SessionStatus;
	profile: Profile | null;
	/** Why the last session ended, so Log in can explain it. */
	notice: EndReason | null;
	restore: () => Promise<void>;
	signIn: (profile: Profile, token: string) => Promise<void>;
	setProfile: (profile: Profile) => void;
	signOut: (reason: EndReason) => Promise<void>;
	listenForUnauthorized: () => void;
};

/* @info - Holds who is signed in, never credentials. The token is in secure storage, and PINs, OTPs and BVNs are never kept here. */
export const useSession = create<SessionState>()((set, get) => ({
	status: "signed-out",
	profile: null,
	notice: null,
	async restore() {
		const token = await getToken();
		set({ status: token ? "locked" : "signed-out" });
	},
	async signIn(profile, token) {
		await setToken(token);
		resetUnauthorized();
		set({ status: "signed-in", profile, notice: null });
	},
	setProfile(profile) {
		set({ profile });
	},
	async signOut(reason) {
		await clearToken();
		set({ status: "signed-out", profile: null, notice: reason });
	},
	listenForUnauthorized() {
		onUnauthorized(() => void get().signOut("unauthorized"));
	},
}));
