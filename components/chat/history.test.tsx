import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import { useChatPrefill } from "../../stores/chat-prefill";
import { renderThemed } from "../ui/test-utils";
import { HistoryConversationScreen } from "./history-conversation";
import { HistoryScreen } from "./history-screen";

const mockRouter = {
	push: jest.fn(),
	replace: jest.fn(),
	back: jest.fn(),
	canGoBack: jest.fn(() => true),
	dismissTo: jest.fn(),
};
jest.mock("expo-router", () => ({
	useRouter: () => mockRouter,
	useFocusEffect: (cb: () => undefined | (() => void)) => {
		const { useEffect } = require("react");
		useEffect(() => cb(), []);
	},
}));

let mockClient = createMockApi({ delayMs: 0 });
jest.mock("../../services/api", () => ({
	...jest.requireActual("../../services/api"),
	getApi: () => mockClient.api,
}));

beforeEach(() => {
	mockClient = createMockApi({ delayMs: 0 });
	for (const fn of Object.values(mockRouter)) {
		if (typeof fn === "function" && "mockClear" in fn) fn.mockClear();
	}
	useChatPrefill.setState({ text: null });
});

const btn = (name: string | RegExp) => screen.getByRole("button", { name });

/** Presses the confirm button of the last Alert. */
function confirmAlert(label: string) {
	const spy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
	return {
		spy,
		press: () => {
			const buttons = spy.mock.calls[0]?.[2] ?? [];
			buttons.find((b) => b.text === label)?.onPress?.();
		},
	};
}

describe("History load more", () => {
	it("keeps the list and shows a line when the next page fails", async () => {
		for (let i = 0; i < 25; i++) {
			await mockClient.api.chat.interpret({ text: "hello" });
		}
		await renderThemed(<HistoryScreen />);
		await screen.findByText("Load more");
		const real = mockClient.api.chat.history.list;
		mockClient.api.chat.history.list = async (r) => {
			if (r?.cursor) throw new ApiError("network");
			return real(r);
		};
		await fireEvent.press(screen.getByText("Load more"));
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(screen.getByText("Load more")).toBeTruthy();
		expect(screen.getAllByText("hello").length).toBeGreaterThan(5);
	});
});

describe("History list", () => {
	it("shows the empty line", async () => {
		await renderThemed(<HistoryScreen />);
		expect(
			await screen.findByText(
				"No chats yet. Your conversations will show here.",
			),
		).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull();
	});

	it("shows skeletons while loading", async () => {
		let release: () => void = () => undefined;
		const real = mockClient.api.chat.history.list;
		mockClient.api.chat.history.list = (r) =>
			new Promise((resolve, reject) => {
				release = () => real(r).then(resolve, reject);
			});
		await renderThemed(<HistoryScreen />);
		expect(screen.getByTestId("history-loading")).toBeTruthy();
		await act(async () => release());
		await screen.findByText(/No chats yet/);
	});

	it("lists newest first with the outcome, and opens one", async () => {
		await mockClient.api.chat.interpret({ text: "Pay Bukola" });
		await mockClient.api.chat.interpret({ text: "Send 20k to Bukola" });
		await renderThemed(<HistoryScreen />);
		const rows = await screen.findAllByRole("button", {
			name: /, (Question|Not paid)$/,
		});
		expect(rows[0]?.props.accessibilityLabel).toBe(
			"Send 20k to Bukola, Not paid",
		);
		expect(rows[1]?.props.accessibilityLabel).toBe("Pay Bukola, Question");
		await fireEvent.press(rows[0] as never);
		expect(mockRouter.push).toHaveBeenCalledWith(
			expect.stringMatching(/^\/chat-history\/chat-\d+$/),
		);
	});

	it("loads 20, then more", async () => {
		for (let i = 0; i < 25; i++) {
			await mockClient.api.chat.interpret({ text: `hello ${i}` });
		}
		await renderThemed(<HistoryScreen />);
		await screen.findByText("hello 24");
		expect(screen.queryByText("hello 4")).toBeNull();
		await fireEvent.press(btn("Load more"));
		expect(await screen.findByText("hello 4")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
	});

	it("shows the error with Try again", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<HistoryScreen />);
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		await fireEvent.press(btn("Try again"));
		expect(await screen.findByText(/No chats yet/)).toBeTruthy();
	});

	it("Clear all needs a confirm and leaves Activity alone", async () => {
		await mockClient.api.chat.interpret({ text: "hello one" });
		const activity = await mockClient.api.account.getActivity();
		await renderThemed(<HistoryScreen />);
		await screen.findByText("hello one");
		const alert = confirmAlert("Clear all");
		await fireEvent.press(btn("Clear all"));
		expect(alert.spy).toHaveBeenCalledTimes(1);
		expect(screen.getByText("hello one")).toBeTruthy();
		alert.press();
		expect(await screen.findByText(/No chats yet/)).toBeTruthy();
		expect(await mockClient.api.account.getActivity()).toEqual(activity);
		alert.spy.mockRestore();
	});

	it("Cancel on the confirm keeps the chats", async () => {
		await mockClient.api.chat.interpret({ text: "hello one" });
		await renderThemed(<HistoryScreen />);
		await screen.findByText("hello one");
		const alert = confirmAlert("Cancel");
		await fireEvent.press(btn("Clear all"));
		alert.press();
		expect(screen.getByText("hello one")).toBeTruthy();
		expect((await mockClient.api.chat.history.list()).items).toHaveLength(1);
		alert.spy.mockRestore();
	});
});

const pay = async (turnId: string) => {
	await mockClient.api.transfers.send({
		bank: "GTBank",
		number: "0142778903",
		amountKobo: 2_000_000,
		idempotencyKey: "k1",
		pin: "4829",
		chatTurn: turnId,
	});
};

describe("Conversation", () => {
	it("shows messages, a question and a Sent outcome, with no way to pay", async () => {
		const q = await mockClient.api.chat.interpret({ text: "Pay Bukola" });
		const r = await mockClient.api.chat.interpret({
			text: "Send 20k to Bukola",
			conversationId: q.conversationId,
		});
		await pay(r.turnId);
		await renderThemed(<HistoryConversationScreen id={q.conversationId} />);
		expect(await screen.findByText("Pay Bukola")).toBeTruthy();
		expect(screen.getByText("How much should I send to Bukola?")).toBeTruthy();
		expect(screen.getByText("Sent")).toBeTruthy();
		expect(screen.getByText("₦20,000.00 to Bukola Salami")).toBeTruthy();
		for (const name of ["Approve", "Pay again", "Pay", "Send"]) {
			expect(screen.queryByRole("button", { name })).toBeNull();
		}
	});

	it("shows Pending with a link to the transaction, not Failed", async () => {
		const r = await mockClient.api.chat.interpret({
			text: "Send 20k to Bukola",
		});
		mockClient.controls.pendingNext = false;
		mockClient.controls.timeoutNext = true;
		await expect(
			mockClient.api.transfers.send({
				bank: "GTBank",
				number: "0142778903",
				amountKobo: 2_000_000,
				idempotencyKey: "k9",
				pin: "4829",
				chatTurn: r.turnId,
			}),
		).rejects.toMatchObject({ kind: "timeout" });
		await renderThemed(<HistoryConversationScreen id={r.conversationId} />);
		expect(await screen.findByText("Pending")).toBeTruthy();
		expect(screen.queryByText("Failed")).toBeNull();
	});

	it("shows a transaction link for a bill that is pending", async () => {
		const r = await mockClient.api.chat.interpret({
			text: "Buy me 1k MTN airtime",
		});
		if (r.kind !== "draft" || r.draft.kind !== "bill") throw new Error("draft");
		mockClient.controls.pendingNext = true;
		const paid = await mockClient.api.bills.pay({
			...r.draft.request,
			idempotencyKey: "k2",
			pin: "4829",
			chatTurn: r.turnId,
		});
		await renderThemed(<HistoryConversationScreen id={r.conversationId} />);
		await fireEvent.press(
			await screen.findByRole("link", { name: "View transaction" }),
		);
		expect(mockRouter.push).toHaveBeenCalledWith(
			`/transaction/${encodeURIComponent(paid.transactionId)}`,
		);
	});

	it("labels a voice note and a photo, with no audio or image", async () => {
		const v = await mockClient.api.chat.sendVoice({
			audio: { uri: "file:///x.m4a", durationMs: 3000 },
		});
		await mockClient.api.chat.readBill({
			image: { uri: "file:///x.jpg", width: 10, height: 10 },
			conversationId: v.conversationId,
		});
		await renderThemed(<HistoryConversationScreen id={v.conversationId} />);
		expect(await screen.findByText("Voice note")).toBeTruthy();
		expect(screen.getByText("From a photo")).toBeTruthy();
		expect(screen.getByText("Photo of a bill")).toBeTruthy();
	});

	it("Ask again hands the sentence to the chat and pays nothing", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		const r = await mockClient.api.chat.interpret({
			text: "Send 20k to Bukola",
		});
		await renderThemed(<HistoryConversationScreen id={r.conversationId} />);
		await fireEvent.press(
			await screen.findByRole("button", { name: /Ask again/ }),
		);
		expect(useChatPrefill.getState().text).toBe("Send 20k to Bukola");
		expect(mockRouter.dismissTo).toHaveBeenCalledWith("/spark");
		expect(send).not.toHaveBeenCalled();
	});

	it("hides a stored sentence that looks like an account number", async () => {
		mockClient.api.chat.history.get = async () => ({
			id: "chat-1",
			title: "x",
			startedAt: new Date().toISOString(),
			turns: [
				{
					id: "t-1",
					said: "send 5k to 0123456789",
					source: "text",
					outcome: "asked",
				},
			],
		});
		await renderThemed(<HistoryConversationScreen id="chat-1" />);
		expect(await screen.findByText("Message hidden")).toBeTruthy();
		expect(screen.queryByText(/0123456789/)).toBeNull();
	});

	it("a photo turn has no Ask again", async () => {
		const p = await mockClient.api.chat.readBill({
			image: { uri: "file:///x.jpg", width: 10, height: 10 },
		});
		await renderThemed(<HistoryConversationScreen id={p.conversationId} />);
		await screen.findByText("Photo of a bill");
		expect(screen.queryByRole("button", { name: /Ask again/ })).toBeNull();
	});

	it("Delete needs a confirm, removes the chat and goes back", async () => {
		const r = await mockClient.api.chat.interpret({ text: "hello one" });
		await renderThemed(<HistoryConversationScreen id={r.conversationId} />);
		await screen.findByText("hello one");
		const alert = confirmAlert("Delete");
		await fireEvent.press(btn("Delete"));
		expect(mockRouter.back).not.toHaveBeenCalled();
		alert.press();
		await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
		expect((await mockClient.api.chat.history.list()).items).toEqual([]);
		alert.spy.mockRestore();
	});

	it("says it cannot find an unknown or unsafe id, without calling the service for the latter", async () => {
		const get = jest.spyOn(mockClient.api.chat.history, "get");
		await renderThemed(<HistoryConversationScreen id="../etc" />);
		expect(
			await screen.findByText("We could not find that chat."),
		).toBeTruthy();
		expect(get).not.toHaveBeenCalled();
	});

	it("says it cannot find a chat that was deleted", async () => {
		await renderThemed(<HistoryConversationScreen id="chat-999" />);
		expect(
			await screen.findByText("We could not find that chat."),
		).toBeTruthy();
	});

	it("shows an error with Try again", async () => {
		const r = await mockClient.api.chat.interpret({ text: "hello one" });
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<HistoryConversationScreen id={r.conversationId} />);
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		await fireEvent.press(btn("Try again"));
		expect(await screen.findByText("hello one")).toBeTruthy();
	});
});
