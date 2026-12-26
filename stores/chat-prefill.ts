import { create } from "zustand";

/* @info - "Ask again" in History hands a sentence to the chat tab. It lives here only until the chat takes it, and is never put in a URL. */
type State = {
	text: string | null;
	set: (text: string) => void;
	take: () => string | null;
};

export const useChatPrefill = create<State>((set, get) => ({
	text: null,
	set: (text) => set({ text }),
	take: () => {
		const { text } = get();
		if (text !== null) set({ text: null });
		return text;
	},
}));
