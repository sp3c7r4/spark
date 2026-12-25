/* @info - Dates for Home and Notifications. Plain code with no Intl, because Intl support varies on low-end Android. Each function takes `now` so tests need no fake timers. Times are the device's local time. */

const DAYS = [
	"Sunday",
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
];
const MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

export function greeting(now: Date): string {
	const hour = now.getHours();
	if (hour < 12) return "Good morning";
	if (hour < 17) return "Good afternoon";
	return "Good evening";
}

const startOfDay = (d: Date) =>
	new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "Today", "Yesterday" or "Tuesday, 22 December". */
export function dayLabel(iso: string, now: Date): string {
	const date = new Date(iso);
	const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
	if (days === 0) return "Today";
	if (days === 1) return "Yesterday";
	return `${DAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** "5:42 PM". */
export function clock(iso: string): string {
	const date = new Date(iso);
	const hour = date.getHours();
	const minutes = String(date.getMinutes()).padStart(2, "0");
	return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`;
}

/** Splits a newest-first list into runs that share a day label. */
export function groupByDay<T>(
	items: T[],
	time: (item: T) => string,
	now: Date,
): { label: string; items: T[] }[] {
	const groups: { label: string; items: T[] }[] = [];
	for (const item of items) {
		const label = dayLabel(time(item), now);
		const last = groups[groups.length - 1];
		if (last?.label === label) last.items.push(item);
		else groups.push({ label, items: [item] });
	}
	return groups;
}

/** "SS" for Satar Sarafa, "C" for one name. */
export function initials(name: string): string {
	const words = name.trim().split(/\s+/).filter(Boolean);
	return words
		.slice(0, 2)
		.map((w) => w[0]?.toUpperCase() ?? "")
		.join("");
}

/** "25 Dec 2026, 5:42 PM". */
export function dateTime(iso: string): string {
	const date = new Date(iso);
	const month = MONTHS[date.getMonth()]?.slice(0, 3);
	return `${date.getDate()} ${month} ${date.getFullYear()}, ${clock(iso)}`;
}
