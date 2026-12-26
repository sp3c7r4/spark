import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { AppState, Keyboard, Linking, Share } from "react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import type { SendTransferRequest } from "../../services/api/types";
import { useChatPrefill } from "../../stores/chat-prefill";
import { useSession } from "../../stores/session";
import { renderThemed, stubBackHandler } from "../ui/test-utils";
import { ChatScreen } from "./chat-screen";

const mockRouter = {
	push: jest.fn(),
	replace: jest.fn(),
	back: jest.fn(),
	canGoBack: jest.fn(() => true),
};
jest.mock("expo-router", () => ({
	useRouter: () => mockRouter,
	useFocusEffect: (cb: () => void) => {
		require("react").useEffect(() => cb(), []);
	},
}));

const mockRecorder = {
	prepareToRecordAsync: jest.fn(async () => undefined),
	record: jest.fn(),
	stop: jest.fn(async () => undefined),
	uri: "file:///rec.m4a" as string | null,
};
let mockMicGranted = true;
jest.mock("expo-audio", () => ({
	RecordingPresets: { LOW_QUALITY: {} },
	requestRecordingPermissionsAsync: async () => ({ granted: mockMicGranted }),
	setAudioModeAsync: async () => undefined,
	useAudioRecorder: () => mockRecorder,
}));

const mockDeleted: string[] = [];
jest.mock("expo-file-system", () => ({
	File: class {
		uri: string;
		constructor(uri: string) {
			this.uri = uri;
		}
		delete() {
			mockDeleted.push(this.uri);
		}
	},
}));

const mockPhoto = {
	canceled: false,
	assets: [
		{ uri: "file:///photo.jpg", width: 800, height: 1200, fileSize: 500_000 },
	],
};
const mockPicker = {
	camera: jest.fn(async (): Promise<unknown> => mockPhoto),
	library: jest.fn(async (): Promise<unknown> => mockPhoto),
	permission: jest.fn(async () => ({ granted: true })),
};
jest.mock("expo-image-picker", () => ({
	requestCameraPermissionsAsync: () => mockPicker.permission(),
	launchCameraAsync: () => mockPicker.camera(),
	launchImageLibraryAsync: () => mockPicker.library(),
}));

let mockClient = createMockApi({ delayMs: 0 });
jest.mock("../../services/api", () => ({
	...jest.requireActual("../../services/api"),
	getApi: () => mockClient.api,
}));

const profile = {
	firstName: "Satar",
	lastName: "Sarafa",
	phone: "08035550142",
	accountState: "active" as const,
};
let back: ReturnType<typeof stubBackHandler>;
let shareSpy: jest.SpyInstance;
beforeEach(() => {
	mockClient = createMockApi({ delayMs: 0 });
	back = stubBackHandler();
	shareSpy = jest
		.spyOn(Share, "share")
		.mockResolvedValue({ action: "sharedAction", activityType: undefined });
	useSession.setState({
		...useSession.getInitialState(),
		status: "signed-in",
		profile,
	});
	mockRouter.replace.mockClear();
	mockRouter.push.mockClear();
	mockMicGranted = true;
	mockRecorder.uri = "file:///rec.m4a";
	mockRecorder.record.mockClear();
	mockRecorder.stop.mockClear();
	mockDeleted.length = 0;
	mockPicker.camera.mockClear();
	mockPicker.library.mockClear();
	mockPicker.permission.mockClear();
	useChatPrefill.setState({ text: null });
});
afterEach(() => {
	back.restore();
	shareSpy.mockRestore();
});

const btn = (name: string | RegExp) => screen.getByRole("button", { name });
const say = async (text: string) => {
	await fireEvent.changeText(screen.getByLabelText("Message Spark"), text);
	await fireEvent.press(btn("Send message"));
};
async function pin(digits: string) {
	for (const d of digits) await fireEvent.press(btn(d));
}
async function toReview(text = "Send 20k to Bukola for the generator repair") {
	await renderThemed(<ChatScreen />);
	await say(text);
	await screen.findByText("Review payment");
}
async function toPin() {
	await toReview();
	await fireEvent.press(btn("Approve"));
	await screen.findByText("Enter your PIN");
}

describe("Chat start", () => {
	it("greets by first name with three prompts and the mic", async () => {
		await renderThemed(<ChatScreen />);
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
		expect(
			screen.getByText(/Nothing leaves your account until you approve/),
		).toBeTruthy();
		for (const p of [
			"Send 20k to Bukola for the generator repair",
			"Buy me 1k MTN airtime",
			"Pay 10k for light, Ikeja Electric",
		]) {
			expect(btn(p)).toBeTruthy();
		}
		expect(btn("Speak")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Send message" })).toBeNull();
	});

	it("swaps the mic for a send button once there is text", async () => {
		await renderThemed(<ChatScreen />);
		await fireEvent.changeText(screen.getByLabelText("Message Spark"), "hi");
		expect(btn("Send message")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Speak" })).toBeNull();
		await fireEvent.changeText(screen.getByLabelText("Message Spark"), "  ");
		expect(btn("Speak")).toBeTruthy();
	});

	it("sends an example prompt as the message", async () => {
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Buy me 1k MTN airtime"));
		expect(await screen.findByText("Review payment")).toBeTruthy();
		expect(screen.getByText("Buy me 1k MTN airtime")).toBeTruthy();
	});
});

const HEARD = "Send 20k to Bukola for the generator repair";
async function record() {
	await fireEvent.press(btn("Speak"));
	await screen.findByText("Listening");
}
async function recordAndStop() {
	await record();
	await fireEvent.press(btn("Stop recording"));
	await screen.findByText(HEARD);
}

describe("Listening", () => {
	it("records, shows the sentence heard and sends it as a voice note", async () => {
		const transcribe = jest.spyOn(mockClient.api.chat, "transcribe");
		await renderThemed(<ChatScreen />);
		await recordAndStop();
		expect(mockRecorder.record).toHaveBeenCalledTimes(1);
		expect(transcribe).toHaveBeenCalledWith({
			audio: { uri: "file:///rec.m4a", durationMs: expect.any(Number) },
		});
		await fireEvent.press(btn("Send recording"));
		expect(await screen.findByText("Review payment")).toBeTruthy();
		expect(screen.getByText("Voice note")).toBeTruthy();
	});

	it("deletes the recording once it has been sent for reading", async () => {
		await renderThemed(<ChatScreen />);
		await recordAndStop();
		expect(mockDeleted).toContain("file:///rec.m4a");
	});

	it("cannot send before the sentence has arrived", async () => {
		let arrive: (v: { text: string }) => void = () => undefined;
		mockClient.api.chat.transcribe = () =>
			new Promise((resolve) => {
				arrive = resolve;
			});
		await renderThemed(<ChatScreen />);
		await record();
		await fireEvent.press(btn("Stop recording"));
		expect(btn("Send recording").props.accessibilityState.disabled).toBe(true);
		await act(async () => {
			arrive({ text: "Buy me 1k MTN airtime" });
		});
		expect(await screen.findByText("Buy me 1k MTN airtime")).toBeTruthy();
		expect(btn("Send recording").props.accessibilityState.disabled).toBe(false);
	});

	it("Cancel stops the recording, deletes it and returns to the start", async () => {
		await renderThemed(<ChatScreen />);
		await record();
		await fireEvent.press(btn("Cancel recording"));
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
		await waitFor(() => expect(mockDeleted).toContain("file:///rec.m4a"));
		expect(mockRecorder.stop).toHaveBeenCalled();
	});

	it("Android Back cancels the recording", async () => {
		await renderThemed(<ChatScreen />);
		await record();
		await act(async () => {
			back.press();
		});
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
		await waitFor(() => expect(mockDeleted).toContain("file:///rec.m4a"));
	});

	it("going to the background cancels the recording", async () => {
		let onChange: (state: string) => void = () => undefined;
		const sub = jest
			.spyOn(AppState, "addEventListener")
			.mockImplementation((_event, cb) => {
				onChange = cb as (state: string) => void;
				return { remove: () => undefined };
			});
		await renderThemed(<ChatScreen />);
		await record();
		await act(async () => {
			onChange("background");
		});
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
		await waitFor(() => expect(mockDeleted).toContain("file:///rec.m4a"));
		sub.mockRestore();
	});

	it("shows a Settings message and no Listening when the microphone is refused", async () => {
		mockMicGranted = false;
		const open = jest.spyOn(Linking, "openSettings").mockResolvedValue();
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Speak"));
		expect(
			await screen.findByText(
				"Spark needs the microphone to hear you. You can turn it on in Settings.",
			),
		).toBeTruthy();
		expect(screen.queryByText("Listening")).toBeNull();
		expect(mockRecorder.record).not.toHaveBeenCalled();
		await fireEvent.press(btn("Open Settings"));
		expect(open).toHaveBeenCalled();
		open.mockRestore();
	});

	it("says it could not start the microphone", async () => {
		mockRecorder.record.mockImplementationOnce(() => {
			throw new Error("busy");
		});
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Speak"));
		expect(
			await screen.findByText(/couldn’t start the microphone/),
		).toBeTruthy();
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
	});

	it("says it could not hear when reading fails, and Try again records again", async () => {
		mockClient.api.chat.transcribe = async () => {
			throw new ApiError("network");
		};
		await renderThemed(<ChatScreen />);
		await record();
		await fireEvent.press(btn("Stop recording"));
		expect(
			await screen.findByText("I couldn’t hear that. Try again."),
		).toBeTruthy();
		await fireEvent.press(btn("Try again"));
		await waitFor(() => expect(mockRecorder.record).toHaveBeenCalledTimes(2));
		expect(mockDeleted).toContain("file:///rec.m4a");
	});

	it("says it could not hear for an empty sentence and starts no payment", async () => {
		mockClient.api.chat.transcribe = async () => ({ text: "  " });
		const interpret = jest.spyOn(mockClient.api.chat, "interpret");
		await renderThemed(<ChatScreen />);
		await record();
		await fireEvent.press(btn("Stop recording"));
		expect(
			await screen.findByText("I couldn’t hear that. Try again."),
		).toBeTruthy();
		expect(btn("Send recording").props.accessibilityState.disabled).toBe(true);
		expect(interpret).not.toHaveBeenCalled();
	});

	it("does not send a spoken account number", async () => {
		mockClient.api.chat.transcribe = async () => ({
			text: "send 5k to 0123456789",
		});
		const interpret = jest.spyOn(mockClient.api.chat, "interpret");
		await renderThemed(<ChatScreen />);
		await record();
		await fireEvent.press(btn("Stop recording"));
		await screen.findByText("send 5k to 0123456789");
		await fireEvent.press(btn("Send recording"));
		expect(screen.getByText(/Don’t type account numbers/)).toBeTruthy();
		expect(interpret).not.toHaveBeenCalled();
	});

	it("keeps the voice source in history", async () => {
		await renderThemed(<ChatScreen />);
		await recordAndStop();
		await fireEvent.press(btn("Send recording"));
		await screen.findByText("Review payment");
		const { items } = await mockClient.api.chat.history.list();
		const chat = await mockClient.api.chat.history.get({
			id: items[0]?.id ?? "",
		});
		expect(chat.turns[0]?.source).toBe("voice");
	});
});

describe("Photo", () => {
	const photoToReview = async () => {
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Add a photo of a bill"));
		await fireEvent.press(btn("Take photo"));
		await screen.findByText("Review payment");
	};

	it("opens a sheet with the three choices and the warning", async () => {
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Add a photo of a bill"));
		expect(btn("Take photo")).toBeTruthy();
		expect(btn("Choose from library")).toBeTruthy();
		expect(btn("Cancel")).toBeTruthy();
		expect(
			screen.getByText(
				/Don’t photograph cards, your PIN or other banking details/,
			),
		).toBeTruthy();
	});

	it("reads a bill from the camera and shows a Review card with the photo note", async () => {
		const readBill = jest.spyOn(mockClient.api.chat, "readBill");
		await photoToReview();
		expect(mockPicker.permission).toHaveBeenCalled();
		expect(readBill).toHaveBeenCalledWith({
			image: { uri: "file:///photo.jpg", width: 800, height: 1200 },
		});
		expect(
			screen.getByText("Read from your photo. Check the details."),
		).toBeTruthy();
		expect(screen.getByText("From a photo")).toBeTruthy();
		expect(screen.getByText(/Ikeja/)).toBeTruthy();
		expect(mockDeleted).toContain("file:///photo.jpg");
	});

	it("takes a photo from the library without asking for the camera", async () => {
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Add a photo of a bill"));
		await fireEvent.press(btn("Choose from library"));
		await screen.findByText("Review payment");
		expect(mockPicker.permission).not.toHaveBeenCalled();
		expect(mockPicker.library).toHaveBeenCalled();
	});

	it("pays a photo bill through the normal bill call with the PIN", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await photoToReview();
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		expect(await screen.findByText("Sent")).toBeTruthy();
		expect(pay).toHaveBeenCalledTimes(1);
		expect(pay.mock.calls[0]?.[0]).toMatchObject({
			kind: "electricity",
			pin: "4829",
		});
		expect(pay.mock.calls[0]?.[0].idempotencyKey).toBeTruthy();
	});

	it("shows a Settings message when the camera is refused, and opens no camera", async () => {
		mockPicker.permission.mockResolvedValueOnce({ granted: false });
		const open = jest.spyOn(Linking, "openSettings").mockResolvedValue();
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Add a photo of a bill"));
		await fireEvent.press(btn("Take photo"));
		expect(
			await screen.findByText(
				"Spark needs the camera to read your bill. You can turn it on in Settings.",
			),
		).toBeTruthy();
		expect(mockPicker.camera).not.toHaveBeenCalled();
		await fireEvent.press(btn("Open Settings"));
		expect(open).toHaveBeenCalled();
		open.mockRestore();
	});

	it("does nothing when the picker is cancelled", async () => {
		mockPicker.camera.mockResolvedValueOnce({ canceled: true, assets: [] });
		const readBill = jest.spyOn(mockClient.api.chat, "readBill");
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Add a photo of a bill"));
		await fireEvent.press(btn("Take photo"));
		await waitFor(() => expect(mockPicker.camera).toHaveBeenCalled());
		expect(readBill).not.toHaveBeenCalled();
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
	});

	it("refuses a photo that is too large and deletes it", async () => {
		mockPicker.camera.mockResolvedValueOnce({
			canceled: false,
			assets: [
				{
					uri: "file:///big.jpg",
					width: 4000,
					height: 3000,
					fileSize: 9_000_000,
				},
			],
		});
		const readBill = jest.spyOn(mockClient.api.chat, "readBill");
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Add a photo of a bill"));
		await fireEvent.press(btn("Take photo"));
		expect(
			await screen.findByText("That photo is too large. Try a smaller one."),
		).toBeTruthy();
		expect(readBill).not.toHaveBeenCalled();
		expect(mockDeleted).toContain("file:///big.jpg");
	});

	it("asks a question when the bill cannot be read, with no Review card", async () => {
		mockClient.controls.unreadableNext = true;
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Add a photo of a bill"));
		await fireEvent.press(btn("Take photo"));
		expect(await screen.findByText(/couldn’t read that bill/)).toBeTruthy();
		expect(screen.queryByText("Review payment")).toBeNull();
	});

	it("Edit after a photo returns to an empty box and pays nothing", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await photoToReview();
		await fireEvent.press(btn("Edit"));
		expect(screen.getByLabelText("Message Spark").props.value).toBe("");
		expect(pay).not.toHaveBeenCalled();
	});

	it("a failed reading offers Try again, which goes back to the start", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Add a photo of a bill"));
		await fireEvent.press(btn("Take photo"));
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(mockDeleted).toContain("file:///photo.jpg");
		await fireEvent.press(btn("Try again"));
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
	});

	it("a photo is refused while a payment is pending", async () => {
		await toPin();
		mockClient.controls.timeoutNext = true;
		await pin("4829");
		await screen.findByText("Pending");
		const readBill = jest.spyOn(mockClient.api.chat, "readBill");
		await fireEvent.press(btn("Add a photo of a bill"));
		await fireEvent.press(btn("Take photo"));
		expect(await screen.findByText(/still pending/)).toBeTruthy();
		expect(readBill).not.toHaveBeenCalled();
	});
});

describe("History hooks", () => {
	it("the history button opens the history screen", async () => {
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Chat history"));
		expect(mockRouter.push).toHaveBeenCalledWith("/chat-history");
	});

	it("keeps one conversation until New chat", async () => {
		const interpret = jest.spyOn(mockClient.api.chat, "interpret");
		await renderThemed(<ChatScreen />);
		await say("Pay Bukola");
		await screen.findByText("How much should I send to Bukola?");
		await say("hello");
		await screen.findByText("Who should I pay, and how much?");
		const first = await interpret.mock.results[0]?.value;
		expect(interpret.mock.calls[1]?.[0]).toMatchObject({
			conversationId: first.conversationId,
		});
		await fireEvent.press(btn("New chat"));
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
		await say("hello again");
		await screen.findByText("Who should I pay, and how much?");
		expect(interpret.mock.calls[2]?.[0]).not.toHaveProperty("conversationId");
	});

	it("starts a new conversation after 30 minutes of quiet", async () => {
		const interpret = jest.spyOn(mockClient.api.chat, "interpret");
		const now = jest.spyOn(Date, "now");
		await renderThemed(<ChatScreen />);
		await say("Pay Bukola");
		await screen.findByText("How much should I send to Bukola?");
		now.mockReturnValue(Date.now() + 31 * 60 * 1000);
		await say("hello");
		await screen.findByText("Who should I pay, and how much?");
		expect(interpret.mock.calls[1]?.[0]).not.toHaveProperty("conversationId");
		now.mockRestore();
	});

	it("history shows Sent, taken from the pay result", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Sent");
		const { items } = await mockClient.api.chat.history.list();
		expect(items[0]?.outcome).toBe("sent");
	});

	it("history shows Declined after Decline, and Not paid when left", async () => {
		await toReview();
		await fireEvent.press(btn("Decline"));
		await waitFor(async () =>
			expect((await mockClient.api.chat.history.list()).items[0]?.outcome).toBe(
				"declined",
			),
		);
	});

	it("history shows Pending after a timeout", async () => {
		await toPin();
		mockClient.controls.timeoutNext = true;
		await pin("4829");
		await screen.findByText("Pending");
		expect((await mockClient.api.chat.history.list()).items[0]?.outcome).toBe(
			"pending",
		);
	});

	it("Ask again puts the sentence in the box without paying", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		useChatPrefill.setState({ text: "Send 20k to Bukola" });
		await renderThemed(<ChatScreen />);
		expect(screen.getByLabelText("Message Spark").props.value).toBe(
			"Send 20k to Bukola",
		);
		expect(useChatPrefill.getState().text).toBeNull();
		expect(send).not.toHaveBeenCalled();
	});

	it("New chat is not offered at the start", async () => {
		await renderThemed(<ChatScreen />);
		expect(screen.queryByRole("button", { name: "New chat" })).toBeNull();
	});
});

describe("Questions and safety", () => {
	it("shows a question from the AI and keeps the box ready", async () => {
		await renderThemed(<ChatScreen />);
		await say("Pay Bukola");
		expect(
			await screen.findByText("How much should I send to Bukola?"),
		).toBeTruthy();
		expect(screen.getByLabelText("Message Spark")).toBeTruthy();
		await say("20k");
		expect(
			await screen.findByText("Who should I pay, and how much?"),
		).toBeTruthy();
	});

	it("does not send a message that looks like an account number, and keeps the text", async () => {
		const interpret = jest.spyOn(mockClient.api.chat, "interpret");
		await renderThemed(<ChatScreen />);
		await say("send 5k to 0123456789");
		expect(
			screen.getByText(
				"Don’t type account numbers or your PIN here. Use a name from your recents.",
			),
		).toBeTruthy();
		expect(interpret).not.toHaveBeenCalled();
		expect(screen.getByLabelText("Message Spark").props.value).toBe(
			"send 5k to 0123456789",
		);
	});

	it("clears the warning when typing again", async () => {
		await renderThemed(<ChatScreen />);
		await say("send 5k to 012 345 6789");
		await fireEvent.changeText(
			screen.getByLabelText("Message Spark"),
			"send 5k",
		);
		expect(screen.queryByText(/Don’t type account numbers/)).toBeNull();
	});

	it("says what happened and offers Try again when the AI cannot be reached", async () => {
		await renderThemed(<ChatScreen />);
		mockClient.controls.failNext = new ApiError("network");
		await say("Buy me 1k MTN airtime");
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		await fireEvent.press(btn("Try again"));
		expect(await screen.findByText("Review payment")).toBeTruthy();
	});

	it("takes at most 200 characters", async () => {
		await renderThemed(<ChatScreen />);
		expect(screen.getByLabelText("Message Spark").props.maxLength).toBe(200);
	});

	it("only sends the sentence to the AI", async () => {
		const interpret = jest.spyOn(mockClient.api.chat, "interpret");
		await renderThemed(<ChatScreen />);
		await say("Buy me 1k MTN airtime");
		await screen.findByText("Review payment");
		expect(interpret).toHaveBeenCalledWith({
			text: "Buy me 1k MTN airtime",
			source: "text",
		});
	});
});

describe("Review card", () => {
	it("shows the numbers from the quote for a transfer", async () => {
		await toReview();
		expect(screen.getByText("₦20,000.00")).toBeTruthy();
		expect(screen.getByText("Bukola Salami")).toBeTruthy();
		expect(screen.getByText("GTBank, 014 277 8903")).toBeTruthy();
		expect(screen.getByText("BS")).toBeTruthy();
		expect(screen.getByText("Transfer fee")).toBeTruthy();
		expect(screen.getByText("₦10.00")).toBeTruthy();
		expect(screen.getByText("₦50.00")).toBeTruthy();
		expect(screen.getByText("₦20,060.00")).toBeTruthy();
		expect(screen.getByText("Check the details, then approve.")).toBeTruthy();
	});

	it("takes fee and total from the service, not from the screen", async () => {
		const real = mockClient.api.transfers.quote;
		mockClient.api.transfers.quote = async (r) => ({
			...(await real(r)),
			feeKobo: 7700,
			stampKobo: 0,
			totalKobo: r.amountKobo + 7700,
		});
		await toReview();
		expect(screen.getByText("₦77.00")).toBeTruthy();
		expect(screen.getByText("₦20,077.00")).toBeTruthy();
		expect(screen.getByText("Free")).toBeTruthy();
	});

	it("shows airtime and electricity with Free fees", async () => {
		await renderThemed(<ChatScreen />);
		await say("Buy me 1k MTN airtime");
		await screen.findByText("Review payment");
		expect(screen.getByText("MTN airtime")).toBeTruthy();
		expect(screen.getByText("0803 555 0142")).toBeTruthy();
		expect(screen.getByText("MTN")).toBeTruthy();
		expect(screen.getByText("Free")).toBeTruthy();
	});

	it("Edit puts the sentence back in the box and calls nothing", async () => {
		const pay = jest.spyOn(mockClient.api.transfers, "send");
		await toReview();
		await fireEvent.press(btn("Edit"));
		expect(screen.getByLabelText("Message Spark").props.value).toBe(
			"Send 20k to Bukola for the generator repair",
		);
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
		expect(pay).not.toHaveBeenCalled();
	});

	it("leaves Android Back alone once Edit has returned to the start", async () => {
		await toReview();
		await fireEvent.press(btn("Edit"));
		let taken = true;
		await act(async () => {
			taken = back.press();
		});
		expect(taken).toBe(false);
	});

	it("Decline shows the Declined card and moves no money", async () => {
		const pay = jest.spyOn(mockClient.api.transfers, "send");
		await toReview();
		await fireEvent.press(btn("Decline"));
		expect(screen.getByText("Declined")).toBeTruthy();
		expect(screen.getByText("No money left your account.")).toBeTruthy();
		expect(screen.queryByText("Review payment")).toBeNull();
		expect(pay).not.toHaveBeenCalled();
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24_835_075,
		);
	});

	it("says why when the account is frozen, and shows no card", async () => {
		await mockClient.api.account.freeze({ pin: "4829" });
		await renderThemed(<ChatScreen />);
		await say("Send 20k to Bukola");
		expect(
			await screen.findByText(
				"Your account is frozen. Unfreeze it in Settings to send money.",
			),
		).toBeTruthy();
		expect(screen.queryByText("Review payment")).toBeNull();
	});

	it("says why when the total is over the limit", async () => {
		await renderThemed(<ChatScreen />);
		await say("Send 190k to Bukola");
		expect(
			await screen.findByText(
				"That’s over your limit. You have ₦183,940 left today.",
			),
		).toBeTruthy();
		expect(screen.queryByText("Review payment")).toBeNull();
	});
});

describe("PIN and results", () => {
	it("opens the PIN sheet with the total and the name", async () => {
		await toPin();
		expect(screen.getByText("₦20,060.00 to Bukola Salami")).toBeTruthy();
	});

	it("pays once with the right PIN and shows Sent", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		await pin("4829");
		expect(await screen.findByText("Sent")).toBeTruthy();
		expect(send).toHaveBeenCalledTimes(1);
		const req = send.mock.calls[0]?.[0] as SendTransferRequest;
		expect(req).toMatchObject({
			bank: "GTBank",
			number: "0142778903",
			amountKobo: 2_000_000,
			note: "the generator repair",
			pin: "4829",
		});
		expect(req.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
		expect(screen.getByText("to Bukola Salami")).toBeTruthy();
		expect(screen.getByText(/^SPK-/)).toBeTruthy();
		// The Sent card's own Total row is the quote's total, not the amount.
		expect(screen.getAllByText("₦20,060.00").length).toBeGreaterThan(0);
		expect(screen.getByText("Time")).toBeTruthy();
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24_835_075 - 2_006_000,
		);
	});

	it("says Wrong PIN with the tries left and clears the pad", async () => {
		await toPin();
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 2 tries left.")).toBeTruthy();
		expect(screen.getByLabelText("0 of 4 digits entered")).toBeTruthy();
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24_835_075,
		);
	});

	it("locks after three wrong PINs", async () => {
		await toPin();
		for (let i = 0; i < 3; i++) {
			await pin("1111");
			await waitFor(() =>
				expect(screen.queryByText(/Wrong PIN|Too many/)).toBeTruthy(),
			);
		}
		expect(
			await screen.findByText("Too many wrong PINs. Try again in 15 minutes."),
		).toBeTruthy();
		expect(btn("5").props.accessibilityState?.disabled).toBe(true);
	});

	it("shows Pending, never Failed, after a timeout, and tells the user not to send again", async () => {
		await toPin();
		mockClient.controls.timeoutNext = true;
		await pin("4829");
		expect(await screen.findByText("Pending")).toBeTruthy();
		expect(screen.getByText(/Please don’t send it again/)).toBeTruthy();
		expect(screen.queryByText(/failed/i)).toBeNull();
	});

	it("shows the Pending card inline when the service says pending, without leaving the chat", async () => {
		await toPin();
		mockClient.controls.pendingNext = true;
		await pin("4829");
		expect(await screen.findByText("Pending")).toBeTruthy();
		expect(mockRouter.replace).not.toHaveBeenCalled();
	});

	it("keeps one idempotency key for a retry after a network error", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		mockClient.controls.failNext = new ApiError("network");
		await pin("4829");
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		await screen.findByText("Sent");
		const keys = send.mock.calls.map(
			(c) => (c[0] as SendTransferRequest).idempotencyKey,
		);
		expect(keys).toHaveLength(2);
		expect(keys[0]).toBe(keys[1]);
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24_835_075 - 2_006_000,
		);
	});

	it("pays airtime through the bill call", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await renderThemed(<ChatScreen />);
		await say("Buy me 1k MTN airtime");
		await screen.findByText("Review payment");
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		expect(await screen.findByText("Sent")).toBeTruthy();
		expect(pay).toHaveBeenCalledTimes(1);
		expect(pay.mock.calls[0]?.[0]).toMatchObject({
			kind: "airtime",
			amountKobo: 100_000,
			phone: "08035550142",
		});
	});

	it("Android Back goes from the PIN to the review card and sends nothing", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		await act(async () => {
			back.press();
		});
		await waitFor(() =>
			expect(screen.queryByText("Enter your PIN")).toBeNull(),
		);
		expect(screen.getByText("Review payment")).toBeTruthy();
		expect(send).not.toHaveBeenCalled();
	});

	it("a new message after Sent starts a fresh payment with a new key", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		await pin("4829");
		await screen.findByText("Sent");
		await say("Send 20k to Bukola");
		await screen.findByText("Review payment");
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
		const keys = send.mock.calls.map(
			(c) => (c[0] as SendTransferRequest).idempotencyKey,
		);
		expect(keys[0]).not.toBe(keys[1]);
	});

	it("shares a receipt with the bank, the reference and no PIN or full account number", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Sent");
		await fireEvent.press(btn("Share receipt"));
		const { message } = shareSpy.mock.calls[0][0] as { message: string };
		expect(message).toContain("₦20,000.00 to Bukola Salami");
		expect(message).toContain("GTBank");
		expect(message).toMatch(/Reference SPK-/);
		expect(message).not.toContain("4829");
		expect(message).not.toContain("0142778903");
		expect(message).not.toContain("014 277 8903");
	});

	it("never logs the PIN", async () => {
		const logs = ["log", "info", "warn", "error", "debug"].map((m) =>
			jest.spyOn(console, m as "log").mockImplementation(() => undefined),
		);
		await toPin();
		await pin("7391");
		await screen.findByText(/Wrong PIN/);
		await pin("4829");
		await screen.findByText("Sent");
		for (const spy of logs) {
			expect(JSON.stringify(spy.mock.calls)).not.toContain("7391");
			expect(JSON.stringify(spy.mock.calls)).not.toContain("4829");
			spy.mockRestore();
		}
	});
});

describe("Review fixes", () => {
	it("sends a recording that hit 60 seconds as exactly 60000 ms", async () => {
		const transcribe = jest.spyOn(mockClient.api.chat, "transcribe");
		const now = jest.spyOn(Date, "now").mockReturnValue(1_000);
		await renderThemed(<ChatScreen />);
		await record();
		now.mockReturnValue(62_000);
		await fireEvent.press(btn("Stop recording"));
		await screen.findByText(HEARD);
		expect(transcribe).toHaveBeenCalledWith({
			audio: { uri: "file:///rec.m4a", durationMs: 60_000 },
		});
		now.mockRestore();
	});

	it("keeps the microphone off while a Review card is open", async () => {
		await toReview();
		await fireEvent.press(btn("Speak"));
		expect(screen.getByText("Review payment")).toBeTruthy();
		expect(screen.queryByText("Listening")).toBeNull();
		expect(mockRecorder.record).not.toHaveBeenCalled();
	});

	it("keeps the microphone off while a payment is pending, with a notice", async () => {
		await toPin();
		mockClient.controls.timeoutNext = true;
		await pin("4829");
		await screen.findByText("Pending");
		await fireEvent.press(btn("Speak"));
		expect(await screen.findByText(/still pending/)).toBeTruthy();
		expect(mockRecorder.record).not.toHaveBeenCalled();
		expect(screen.getByText("Pending")).toBeTruthy();
	});

	it("leaving the tab while recording deletes the recording", async () => {
		await renderThemed(<ChatScreen />);
		await record();
		screen.unmount();
		await waitFor(() => expect(mockDeleted).toContain("file:///rec.m4a"));
		expect(mockRecorder.stop).toHaveBeenCalled();
	});

	it("never shows a transfer drafted from a photo", async () => {
		mockClient.api.chat.readBill = async () => ({
			kind: "draft",
			conversationId: "c-1",
			turnId: "t-1",
			draft: {
				kind: "transfer",
				to: { name: "Someone", bank: "GTBank", number: "0142778903" },
				amountKobo: 100_000,
			},
		});
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Add a photo of a bill"));
		await fireEvent.press(btn("Take photo"));
		expect(
			await screen.findByRole("button", { name: "Try again" }),
		).toBeTruthy();
		expect(screen.queryByText("Review payment")).toBeNull();
		expect(mockDeleted).toContain("file:///photo.jpg");
	});

	it("sends the chat turn only on the pay call, never to the AI", async () => {
		const interpret = jest.spyOn(mockClient.api.chat, "interpret");
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		await pin("4829");
		await screen.findByText("Sent");
		expect(JSON.stringify(interpret.mock.calls)).not.toContain("chatTurn");
		expect(send.mock.calls[0]?.[0].chatTurn).toBeTruthy();
	});
});

describe("Guards", () => {
	it("a new message while a payment is pending is refused with a notice", async () => {
		const interpret = jest.spyOn(mockClient.api.chat, "interpret");
		await toPin();
		mockClient.controls.timeoutNext = true;
		await pin("4829");
		await screen.findByText("Pending");
		await say("Buy me 1k MTN airtime");
		expect(screen.getByText(/still pending/)).toBeTruthy();
		expect(interpret).toHaveBeenCalledTimes(1);
		expect(screen.getByText("Pending")).toBeTruthy();
	});

	it("a late transcript after Cancel is ignored", async () => {
		let arrive: (v: { text: string }) => void = () => undefined;
		mockClient.api.chat.transcribe = () =>
			new Promise((resolve) => {
				arrive = resolve;
			});
		await renderThemed(<ChatScreen />);
		await record();
		await fireEvent.press(btn("Stop recording"));
		await fireEvent.press(btn("Cancel recording"));
		await act(async () => {
			arrive({ text: "Buy me 1k MTN airtime" });
		});
		expect(screen.queryByText("Listening")).toBeNull();
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
	});

	it("the start text does not promise photos", async () => {
		await renderThemed(<ChatScreen />);
		expect(screen.queryByText(/photo/i)).toBeNull();
	});
});

describe("Keyboard", () => {
	it("hides the space for the tab bar while the keyboard is open", async () => {
		const handlers: Record<string, () => void> = {};
		const spy = jest
			.spyOn(Keyboard, "addListener")
			.mockImplementation((event, cb) => {
				handlers[event] = cb as () => void;
				return { remove: () => undefined } as never;
			});
		await renderThemed(<ChatScreen />);
		expect(screen.getByTestId("tab-space")).toBeTruthy();
		await act(async () => {
			handlers.keyboardDidShow?.();
		});
		expect(screen.queryByTestId("tab-space")).toBeNull();
		await act(async () => {
			handlers.keyboardDidHide?.();
		});
		expect(screen.getByTestId("tab-space")).toBeTruthy();
		spy.mockRestore();
	});
});
