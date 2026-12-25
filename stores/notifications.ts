import { create } from "zustand";
import { ApiError, getApi } from "../services/api";
import type { AppNotification } from "../services/api/types";

type Status = "idle" | "loading" | "ready" | "error";

type NotificationsState = {
	items: AppNotification[];
	status: Status;
	error: ApiError | null;
	load: () => Promise<void>;
	markRead: (id: string) => Promise<void>;
	markAllRead: () => Promise<void>;
	/** Called whenever a session ends, so the next person never sees this list. */
	reset: () => void;
};

/* @info - Bumped by `reset`. A reply that arrives after a session ended is dropped, so it cannot refill the list. */
let generation = 0;

export const unreadCount = (state: Pick<NotificationsState, "items">) =>
	state.items.filter((n) => !n.read).length;

const toError = (e: unknown) =>
	e instanceof ApiError ? e : new ApiError("unknown");

/* @info - Holds the list so the bell on Home and the Notifications screen agree on one unread count. In memory only. */
export const useNotifications = create<NotificationsState>()((set, get) => ({
	items: [],
	status: "idle",
	error: null,
	async load() {
		const mine = generation;
		set({ status: "loading", error: null });
		try {
			const items = await getApi().notifications.list();
			if (mine === generation) set({ items, status: "ready" });
		} catch (e) {
			if (mine === generation) set({ status: "error", error: toError(e) });
		}
	},
	async markRead(id) {
		const mine = generation;
		if (!get().items.some((n) => n.id === id && !n.read)) return;
		const flip = (read: boolean) =>
			set({
				items: get().items.map((n) => (n.id === id ? { ...n, read } : n)),
			});
		flip(true);
		try {
			await getApi().notifications.markRead(id);
		} catch {
			if (mine === generation) flip(false);
		}
	},
	async markAllRead() {
		const mine = generation;
		const ids = new Set(
			get()
				.items.filter((n) => !n.read)
				.map((n) => n.id),
		);
		if (ids.size === 0) return;
		const flip = (read: boolean) =>
			set({
				items: get().items.map((n) => (ids.has(n.id) ? { ...n, read } : n)),
			});
		flip(true);
		try {
			await getApi().notifications.markAllRead();
		} catch {
			if (mine === generation) flip(false);
		}
	},
	reset() {
		generation += 1;
		set({ items: [], status: "idle", error: null });
	},
}));
