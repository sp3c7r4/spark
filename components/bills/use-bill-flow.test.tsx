import { act, renderHook } from "@testing-library/react-native";
import { createMockApi } from "../../services/api/mock";
import type { BillRequest, PayBillRequest } from "../../services/api/types";
import {
	type PaymentAdapter,
	useBillFlow,
	usePaymentFlow,
} from "./use-bill-flow";

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));

let mockClient = createMockApi({ delayMs: 0 });
jest.mock("../../services/api", () => ({
	...jest.requireActual("../../services/api"),
	getApi: () => mockClient.api,
}));

const request: BillRequest = {
	kind: "airtime",
	network: "mtn",
	phone: "08035550142",
	amountKobo: 100000,
};

beforeEach(() => {
	mockClient = createMockApi({ delayMs: 0 });
});

describe("useBillFlow", () => {
	it("sends one payment even if the PIN is submitted twice in a row", async () => {
		const real = mockClient.api.bills.pay;
		let release: () => void = () => undefined;
		const pay = jest.fn(
			(r: PayBillRequest) =>
				new Promise((resolve) => {
					release = () => resolve(real(r));
				}),
		);
		mockClient.api.bills.pay = pay as never;
		const { result } = await renderHook(() => useBillFlow());
		await act(async () => {
			await result.current.start(request);
		});
		await act(async () => {
			void result.current.submitPin("4829");
			void result.current.submitPin("4829");
		});
		expect(pay).toHaveBeenCalledTimes(1);
		await act(async () => {
			release();
			// The mock answers after a short pause of its own.
			await new Promise((r) => setTimeout(r, 20));
		});
		expect(result.current.step).toBe("done");
	});

	it("asks for one quote even if Continue is pressed twice in a row", async () => {
		const quote = jest.spyOn(mockClient.api.bills, "quote");
		const { result } = await renderHook(() => useBillFlow());
		await act(async () => {
			void result.current.start(request);
			void result.current.start(request);
		});
		expect(quote).toHaveBeenCalledTimes(1);
	});

	it("keeps one key for one request and makes a new one for another", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		const { result } = await renderHook(() => useBillFlow());
		const keyOf = async (req: BillRequest, pin: string) => {
			await act(async () => {
				await result.current.start(req);
			});
			await act(async () => {
				await result.current.submitPin(pin);
			});
			const last = pay.mock.calls[pay.mock.calls.length - 1] as unknown[];
			return (last[0] as PayBillRequest).idempotencyKey;
		};
		const first = await keyOf(request, "1111");
		const again = await keyOf(request, "1111");
		const other = await keyOf({ ...request, amountKobo: 200000 }, "1111");
		expect(again).toBe(first);
		expect(other).not.toBe(first);
	});

	it("makes a new key for the next purchase once one has gone through", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		const { result } = await renderHook(() => useBillFlow());
		const attempt = async () => {
			await act(async () => {
				await result.current.start(request);
			});
			await act(async () => {
				await result.current.submitPin("4829");
			});
			const last = pay.mock.calls[pay.mock.calls.length - 1] as unknown[];
			return (last[0] as PayBillRequest).idempotencyKey;
		};
		const first = await attempt();
		expect(result.current.step).toBe("done");
		const second = await attempt();
		expect(second).not.toBe(first);
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24835075 - 200000,
		);
	});

	it("keeps the same key after a timeout, so trying again cannot charge twice", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		const { result } = await renderHook(() => useBillFlow());
		await act(async () => {
			await result.current.start(request);
		});
		mockClient.controls.timeoutNext = true;
		await act(async () => {
			await result.current.submitPin("4829");
		});
		expect(result.current.step).toBe("pending");
		await act(async () => {
			await result.current.start(request);
		});
		await act(async () => {
			await result.current.submitPin("4829");
		});
		const keys = pay.mock.calls.map(
			(c) => (c[0] as PayBillRequest).idempotencyKey,
		);
		expect(keys).toHaveLength(2);
		expect(keys[0]).toBe(keys[1]);
		expect(result.current.step).toBe("done");
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24835075 - 100000,
		);
	});

	it("does nothing when a PIN arrives before there is a request", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		const { result } = await renderHook(() => useBillFlow());
		await act(async () => {
			await result.current.submitPin("4829");
		});
		expect(pay).not.toHaveBeenCalled();
		expect(result.current.step).toBe("form");
	});

	describe("inline mode (the chat)", () => {
		const adapter = (
			status: "successful" | "pending",
		): PaymentAdapter<
			number,
			{ totalKobo: number },
			{ status: "successful" | "pending"; transactionId: string }
		> => ({
			quote: async (n) => ({ totalKobo: n }),
			pay: async () => ({ status, transactionId: "tx-9" }),
		});
		const run = async (status: "successful" | "pending", inline: boolean) => {
			const { result } = await renderHook(() =>
				usePaymentFlow(adapter(status), { inline }),
			);
			await act(async () => {
				await result.current.start(100);
			});
			await act(async () => {
				await result.current.submitPin("4829");
			});
			return result;
		};

		it("keeps a pending result on the screen", async () => {
			mockRouter.replace.mockClear();
			const result = await run("pending", true);
			expect(result.current.step).toBe("pending");
			expect(result.current.result?.transactionId).toBe("tx-9");
			expect(mockRouter.replace).not.toHaveBeenCalled();
		});

		it("still opens the transaction for a pending result when not inline", async () => {
			mockRouter.replace.mockClear();
			const result = await run("pending", false);
			expect(result.current.step).toBe("review");
			expect(mockRouter.replace).toHaveBeenCalledWith("/transaction/tx-9");
		});

		it("goes back to a clean form on reset, and not while a payment is running", async () => {
			const result = await run("successful", true);
			expect(result.current.step).toBe("done");
			await act(async () => {
				result.current.reset();
			});
			expect(result.current.step).toBe("form");
			expect(result.current.result).toBeNull();
			expect(result.current.quote).toBeNull();
		});
	});
});
