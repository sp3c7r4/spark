import { act, renderHook } from "@testing-library/react-native";
import { ApiError } from "../../services/api";
import { usePinAction } from "./use-pin-action";

jest.mock("expo-router", () => ({
	useRouter: () => ({}),
	Redirect: () => null,
}));

describe("usePinAction", () => {
	it("runs the action once even if the PIN is submitted twice in a row", async () => {
		let release: (v: string) => void = () => undefined;
		const run = jest.fn(
			() =>
				new Promise<string>((resolve) => {
					release = resolve;
				}),
		);
		const done = jest.fn();
		const { result } = await renderHook(() => usePinAction(run, done));
		await act(async () => {
			result.current.start();
		});
		await act(async () => {
			void result.current.submit("4829");
			void result.current.submit("4829");
		});
		expect(run).toHaveBeenCalledTimes(1);
		expect(result.current.busy).toBe(true);
		await act(async () => {
			release("ok");
		});
		expect(done).toHaveBeenCalledWith("ok");
		expect(result.current.open).toBe(false);
		expect(result.current.busy).toBe(false);
	});

	it("does not close while the action is still running", async () => {
		let release: (v: string) => void = () => undefined;
		const run = jest.fn(
			() =>
				new Promise<string>((resolve) => {
					release = resolve;
				}),
		);
		const { result } = await renderHook(() => usePinAction(run, jest.fn()));
		await act(async () => {
			result.current.start();
		});
		await act(async () => {
			void result.current.submit("4829");
		});
		await act(async () => {
			result.current.close();
		});
		expect(result.current.open).toBe(true);
		await act(async () => {
			release("ok");
		});
	});

	it("keeps the sheet open with the tries left on a wrong PIN, and clears the pad", async () => {
		const run = jest
			.fn()
			.mockRejectedValue(
				new ApiError("validation", undefined, { triesLeft: 1 }),
			);
		const { result } = await renderHook(() => usePinAction(run, jest.fn()));
		await act(async () => {
			result.current.start();
		});
		const before = result.current.padKey;
		await act(async () => {
			await result.current.submit("1111");
		});
		expect(result.current.open).toBe(true);
		expect(result.current.message).toBe("Wrong PIN. 1 try left.");
		expect(result.current.padKey).toBe(before + 1);
	});

	it("locks the pad when the service says locked", async () => {
		const run = jest
			.fn()
			.mockRejectedValue(
				new ApiError("locked", undefined, { retryAfterSeconds: 900 }),
			);
		const { result } = await renderHook(() => usePinAction(run, jest.fn()));
		await act(async () => {
			result.current.start();
		});
		await act(async () => {
			await result.current.submit("1111");
		});
		expect(result.current.locked).toBe(true);
		expect(result.current.message).toBe(
			"Too many wrong PINs. Try again in 15 minutes.",
		);
	});

	it("closes and keeps a plain failure for any other error", async () => {
		const run = jest.fn().mockRejectedValue(new ApiError("network"));
		const done = jest.fn();
		const { result } = await renderHook(() => usePinAction(run, done));
		await act(async () => {
			result.current.start();
		});
		await act(async () => {
			await result.current.submit("1111");
		});
		expect(result.current.open).toBe(false);
		expect(result.current.failure).toMatch(/No connection/);
		expect(done).not.toHaveBeenCalled();
	});

	it("forgets an old failure and message when started again", async () => {
		const run = jest.fn().mockRejectedValue(new ApiError("network"));
		const { result } = await renderHook(() => usePinAction(run, jest.fn()));
		await act(async () => {
			result.current.start();
		});
		await act(async () => {
			await result.current.submit("1111");
		});
		await act(async () => {
			result.current.start();
		});
		expect(result.current.failure).toBeNull();
		expect(result.current.message).toBeNull();
	});
});
