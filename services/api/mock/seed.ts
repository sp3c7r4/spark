import type {
	ActivityItem,
	AppNotification,
	TransactionDetail,
} from "../types";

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

type Detail = Pick<TransactionDetail, "bankName" | "people" | "money" | "ids">;
type Draft = Omit<ActivityItem, "balanceAfterKobo" | "createdAt"> & {
	day: number;
	hour: number;
	minute: number;
	detail: Detail;
};

const ME = { label: "From", value: "Satar Sarafa", sub: "Spark, 310 488 2651" };
const free = (label: string) => ({ label, text: "Free" });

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
		detail: {
			people: [
				{
					label: "From",
					value: "Chidi Okafor",
					sub: "Access Bank, 069 114 7302",
				},
				{ label: "To", value: "Satar Sarafa", sub: "Spark, 310 488 2651" },
				{ label: "Note", value: "Freelance design" },
			],
			money: [
				{ label: "Amount", kobo: 2_500_000 },
				free("Fee"),
				{ label: "You received", kobo: 2_500_000 },
			],
			ids: [
				{ label: "Reference", value: "SPK-261225-7F3K92" },
				{ label: "Session ID", value: "000014261225174208415930276184" },
			],
		},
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
		detail: {
			bankName: "GTBank",
			people: [
				{ label: "To", value: "Adaeze Nwosu", sub: "GTBank, 022 836 5147" },
				ME,
				{ label: "Note", value: "School fees" },
			],
			money: [
				{ label: "Amount", kobo: 1_500_000 },
				{ label: "Transfer fee", kobo: 1_000 },
				{ label: "Stamp duty", kobo: 5_000 },
				{ label: "Total", kobo: 1_506_000 },
			],
			ids: [
				{ label: "Reference", value: "SPK-261225-Q8M41D" },
				{ label: "Session ID", value: "100002261225151647702938415562" },
			],
		},
	},
	{
		id: "tx-3",
		kind: "airtime",
		name: "MTN airtime",
		note: "0803 555 0142",
		amountKobo: -100_000,
		status: "successful",
		day: 0,
		hour: 9,
		minute: 5,
		detail: {
			people: [
				{ label: "Phone number", value: "0803 555 0142" },
				{ label: "Network", value: "MTN" },
				ME,
			],
			money: [
				{ label: "Airtime", kobo: 100_000 },
				free("Fee"),
				{ label: "Total", kobo: 100_000 },
			],
			ids: [{ label: "Reference", value: "SPK-261225-2HV7TB" }],
		},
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
		detail: {
			people: [
				{ label: "Provider", value: "Ikeja Electric", sub: "Prepaid" },
				{ label: "Meter number", value: "0101 2233 445" },
				ME,
			],
			money: [
				{ label: "Units", text: "44.4 kWh" },
				free("Fee"),
				{ label: "Total", kobo: 1_000_000 },
			],
			ids: [
				{
					label: "Meter token",
					value: "4471 0926 3358 1190 7724",
					copyValue: "44710926335811907724",
				},
				{ label: "Reference", value: "SPK-261224-W5N0PX" },
			],
		},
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
		minute: 10,
		detail: {
			people: [
				{ label: "To", value: "Bukola Salami", sub: "GTBank, 014 277 8903" },
				ME,
				{ label: "Note", value: "Lunch" },
			],
			money: [
				{ label: "Amount", kobo: 450_000 },
				free("Transfer fee"),
				{ label: "Total", kobo: 450_000 },
			],
			ids: [
				{ label: "Reference", value: "SPK-261224-C9R63J" },
				{ label: "Session ID", value: "100002261224131022580147936205" },
			],
		},
	},
	{
		id: "tx-6",
		kind: "received",
		name: "Tunde Bakare",
		note: "Rent share",
		amountKobo: 4_000_000,
		status: "successful",
		day: 2,
		hour: 18,
		minute: 31,
		detail: {
			people: [
				{ label: "From", value: "Tunde Bakare", sub: "UBA, 208 551 9364" },
				{ label: "To", value: "Satar Sarafa", sub: "Spark, 310 488 2651" },
				{ label: "Note", value: "Rent share" },
			],
			money: [
				{ label: "Amount", kobo: 4_000_000 },
				free("Fee"),
				{ label: "You received", kobo: 4_000_000 },
			],
			ids: [
				{ label: "Reference", value: "SPK-261223-L4Y8GE" },
				{ label: "Session ID", value: "000004261223183119263850714492" },
			],
		},
	},
	{
		id: "tx-7",
		kind: "data",
		name: "MTN data",
		note: "3GB for 7 days",
		amountKobo: -150_000,
		status: "successful",
		day: 2,
		hour: 8,
		minute: 12,
		detail: {
			people: [
				{ label: "Phone number", value: "0803 555 0142" },
				{ label: "Network", value: "MTN" },
				{ label: "Data plan", value: "3GB", sub: "Valid for 7 days" },
			],
			money: [
				{ label: "Data", kobo: 150_000 },
				free("Fee"),
				{ label: "Total", kobo: 150_000 },
			],
			ids: [{ label: "Reference", value: "SPK-261223-K1Z5SA" }],
		},
	},
	{
		id: "tx-8",
		kind: "sent",
		name: "Kelechi Obi",
		note: "Generator fuel",
		amountKobo: -700_000,
		status: "failed",
		day: 3,
		hour: 16,
		minute: 55,
		detail: {
			bankName: "Zenith Bank",
			people: [
				{ label: "To", value: "Kelechi Obi", sub: "Zenith Bank, 221 903 4478" },
				ME,
				{ label: "Note", value: "Generator fuel" },
			],
			money: [
				{ label: "Amount", kobo: 700_000 },
				{ label: "Transfer fee", kobo: 0 },
				{ label: "You were charged", kobo: 0 },
			],
			ids: [
				{ label: "Reference", value: "SPK-261222-N6B2UF" },
				{ label: "Session ID", value: "100002261222165503918274650031" },
			],
		},
	},
	{
		id: "tx-9",
		kind: "received",
		name: "Halima Yusuf",
		note: "Ankara fabric",
		amountKobo: 1_850_000,
		status: "successful",
		day: 3,
		hour: 11,
		minute: 20,
		detail: {
			people: [
				{
					label: "From",
					value: "Halima Yusuf",
					sub: "First Bank, 311 740 2856",
				},
				{ label: "To", value: "Satar Sarafa", sub: "Spark, 310 488 2651" },
				{ label: "Note", value: "Ankara fabric" },
			],
			money: [
				{ label: "Amount", kobo: 1_850_000 },
				free("Fee"),
				{ label: "You received", kobo: 1_850_000 },
			],
			ids: [
				{ label: "Reference", value: "SPK-261222-D3X9VH" },
				{ label: "Session ID", value: "000016261222112037846105293718" },
			],
		},
	},
];

/** Newest first. A pending or failed item did not change the balance, so it carries the balance from before it. */
export function seedActivity(
	now: Date,
	balanceKobo: number,
): TransactionDetail[] {
	let running = balanceKobo;
	return drafts.map(({ day, hour, minute, detail, ...item }) => {
		const balanceAfterKobo = running;
		if (item.status === "successful" || item.status === "pending") {
			running -= item.amountKobo;
		}
		return {
			...item,
			...detail,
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
		target: { to: "transaction", id: "tx-8" },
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
