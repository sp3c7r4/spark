export const MAX_CHAT_LENGTH = 200;

export const SENSITIVE_TEXT_MESSAGE =
	"Don’t type account numbers or your PIN here. Use a name from your recents.";

/* @info - Account numbers and phone numbers have 10 or more digits. Such a message is never sent to the AI. Amounts stay well under that (₦5,000,000 is 7 digits). */
export function looksSensitive(text: string): boolean {
	return text.replace(/[\s-]/g, "").match(/\d{10,}/) !== null;
}
