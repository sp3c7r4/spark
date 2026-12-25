import type { ActivityItem, AppNotification } from "../types";

/* @info - Development history that matches the design boards. Times are set from `now` so Today and Yesterday always have rows. Today's rows are never in the future. */
function stamp(now: Date, daysAgo: number, hour: number, minute: number) {
	const date = new Date(
		now.getFullYear(),
		now.getMonth(),
		now.getDate() - daysAgo,
		hour,
		minute,
	);
	return new Date(Math.min(date.getTime(), now.getTime() - 60_000));
}

type Draft = Omit<ActivityItem, "balanceAfterKobo" | "createdAt"> & {
	day: number;
	hour: number;
	minute: number;
};

const drafts: Draft[] = [
	{
		id: "tx-1",
		kind: "received",
		name: "Chidi Okafor",
		note: "Freelance design",
		amountKobo: 2_500_000,
		status: "successful",
		day: 0,
		hour: 17,
		minute: 42,
	},
	{
		id: "tx-2",
		kind: "sent",
		name: "Adaeze Nwosu",
		note: "School fees",
		amountKobo: -1_506_000,
		status: "pending",
		day: 0,
		hour: 15,
		minute: 16,
	},
	{
		id: "tx-3",
		kind: "airtime",
		name: "MTN airtime",
		note: "0803 555 0142",
		amountKobo: -100_000,
		status: "successful",
		day: 0,
		hour: 11,
		minute: 3,
	},
	{
		id: "tx-4",
		kind: "electricity",
		name: "Ikeja Electric",
		note: "Prepaid meter",
		amountKobo: -1_000_000,
		status: "successful",
		day: 1,
		hour: 19,
		minute: 48,
	},
	{
		id: "tx-5",
		kind: "sent",
		name: "Bukola Salami",
		note: "Lunch",
		amountKobo: -450_000,
		status: "successful",
		day: 1,
		hour: 13,
		minute: 20,
	},
	{
		id: "tx-6",
		kind: "sent",
		name: "Kelechi Obi",
		amountKobo: -700_000,
		status: "failed",
		day: 3,
		hour: 16,
		minute: 55,
	},
];

/** Newest first. A pending or failed item did not change the balance, so it carries the balance from before it. */
export function seedActivity(now: Date, balanceKobo: number): ActivityItem[] {
	let running = balanceKobo;
	return drafts.map(({ day, hour, minute, ...item }) => {
		const balanceAfterKobo = running;
		if (item.status === "successful" || item.status === "pending") {
			running -= item.amountKobo;
		}
		return {
			...item,
			balanceAfterKobo,
			createdAt: stamp(now, day, hour, minute).toISOString(),
		};
	});
}

type NoteDraft = Omit<AppNotification, "createdAt"> & {
	day: number;
	hour: number;
	minute: number;
};

const noteDrafts: NoteDraft[] = [
	{
		id: "n-1",
		kind: "received",
		name: "Chidi Okafor",
		title: "Chidi Okafor sent you ₦25,000",
		body: "Freelance design",
		read: false,
		target: { to: "transaction", id: "tx-1" },
		day: 0,
		hour: 17,
		minute: 42,
	},
	{
		id: "n-2",
		kind: "sent",
		name: "Adaeze Nwosu",
		title: "₦15,060 to Adaeze Nwosu is pending",
		body: "We’ll tell you when GTBank confirms it.",
		read: false,
		target: { to: "transaction", id: "tx-2" },
		day: 0,
		hour: 15,
		minute: 16,
	},
	{
		id: "n-3",
		kind: "security",
		title: "New phone logged in",
		body: "Tecno Camon 30, Lagos. Not you? Freeze your account.",
		read: false,
		target: { to: "settings" },
		day: 0,
		hour: 8,
		minute: 58,
	},
	{
		id: "n-4",
		kind: "token",
		title: "Your electricity token is ready",
		body: "Ikeja Electric, 44.4 kWh. Tap to see it.",
		read: true,
		target: { to: "transaction", id: "tx-4" },
		day: 1,
		hour: 19,
		minute: 48,
	},
	{
		id: "n-5",
		kind: "limit",
		title: "Your daily limit is now ₦200,000",
		body: "You changed this in Settings.",
		read: true,
		target: { to: "settings" },
		day: 1,
		hour: 10,
		minute: 2,
	},
	{
		id: "n-6",
		kind: "failed",
		name: "Kelechi Obi",
		title: "₦7,000 to Kelechi Obi failed",
		body: "No money left your account.",
		read: true,
		target: { to: "transaction", id: "tx-6" },
		day: 3,
		hour: 16,
		minute: 55,
	},
	{
		id: "n-7",
		kind: "welcome",
		title: "Your Spark account is ready",
		body: "Share your account number to get paid.",
		read: true,
		target: { to: "receive" },
		day: 3,
		hour: 9,
		minute: 14,
	},
];

export function seedNotifications(now: Date): AppNotification[] {
	return noteDrafts.map(({ day, hour, minute, ...item }) => ({
		...item,
		createdAt: stamp(now, day, hour, minute).toISOString(),
	}));
}
