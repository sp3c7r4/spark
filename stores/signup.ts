import { create } from "zustand";

type SignupState = {
	/** E.164, for example +2348035550142. */
	phone: string | null;
	/** The number as the user typed it, so Back shows it again. */
	phoneInput: string;
	/** Proves the phone number was verified. Short lived, memory only. */
	token: string | null;
	firstName: string | null;
	setPhone: (phone: string, input: string) => void;
	setVerified: (token: string) => void;
	setFirstName: (name: string) => void;
	reset: () => void;
};

const empty = { phone: null, phoneInput: "", token: null, firstName: null };

/* @info - Progress of an unfinished sign-up, in memory only and never persisted. A code, BVN or PIN is never kept here, they stay in the screen that collects them. */
export const useSignup = create<SignupState>()((set, get) => ({
	...empty,
	setPhone(phone, input) {
		/* @info - A different number starts the progress over, so a token for one number is never used for another. */
		if (get().phone !== phone) {
			set({ phone, phoneInput: input, token: null, firstName: null });
		} else {
			set({ phoneInput: input });
		}
	},
	setVerified(token) {
		set({ token });
	},
	setFirstName(name) {
		set({ firstName: name });
	},
	reset() {
		set(empty);
	},
}));
