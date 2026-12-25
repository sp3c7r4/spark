import { create } from "zustand";
import type { Profile } from "../services/api/types";
import {
	onUnauthorized,
	resetUnauthorized,
} from "../services/api/unauthorized";
import {
	clearName,
	clearToken,
	getName,
	getToken,
	setName,
	setToken,
} from "../services/auth-storage";
import { useNotifications } from "./notifications";

export type SessionStatus = "signed-out" | "locked" | "signed-in";
export type EndReason = "user" | "inactivity" | "unauthorized";

type SessionState = {
	status: SessionStatus;
	profile: Profile | null;
	/** The remembered user's first name, for Log in. Kept while locked. */
	firstName: string | null;
	/** Why the last session ended, so Log in can explain it. */
	notice: EndReason | null;
	restore: () => Promise<void>;
	signIn: (profile: Profile, token: string) => Promise<void>;
	setProfile: (profile: Profile) => void;
	/** `user` forgets this device. Any other reason only locks it. */
	signOut: (reason: EndReason) => Promise<void>;
	listenForUnauthorized: () => void;
};

/* @info - Holds who is signed in, never credentials. The token is in secure storage, and PINs, OTPs and BVNs are never kept here. */
export const useSession = create<SessionState>()((set, get) => ({
	status: "signed-out",
	profile: null,
	firstName: null,
	notice: null,
	async restore() {
		const token = await getToken();
		if (!token) return set({ status: "signed-out", firstName: null });
		set({ status: "locked", firstName: (await getName()) ?? null });
	},
	async signIn(profile, token) {
		await setToken(token);
		await setName(profile.firstName);
		resetUnauthorized();
		set({
			status: "signed-in",
			profile,
			firstName: profile.firstName,
			notice: null,
		});
	},
	setProfile(profile) {
		set({ profile });
	},
	/* @info - Only the user's own Log out forgets the device. Inactivity and an unauthorized reply lock it, so the PIN can bring the user back. */
	async signOut(reason) {
		useNotifications.getState().reset();
		if (reason === "user") {
			await Promise.all([clearToken(), clearName()]);
			set({
				status: "signed-out",
				profile: null,
				firstName: null,
				notice: null,
			});
			return;
		}
		set({ status: "locked", profile: null, notice: reason });
	},
	listenForUnauthorized() {
		onUnauthorized(() => void get().signOut("unauthorized"));
	},
}));
