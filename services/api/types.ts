export type AccountState = "active" | "frozen";

export type Profile = {
	firstName: string;
	lastName: string;
	phone: string;
	accountState: AccountState;
};

/* @info - All money is whole kobo. */
export type Balance = { availableKobo: number };

export type TransferRequest = {
	idempotencyKey: string;
	amountKobo: number;
	recipientAccount: string;
	bank: string;
	note?: string;
};

export type PaymentStatus = "successful" | "pending" | "failed";

/** The outcome of a request that moves money. Pending means the result is not known yet. */
export type PaymentResult =
	| { status: "successful"; reference: string }
	| { status: "pending"; reference: string };

export interface ApiClient {
	account: {
		getProfile(): Promise<Profile>;
		getBalance(): Promise<Balance>;
	};
	payments: {
		transfer(request: TransferRequest): Promise<PaymentResult>;
		getStatus(reference: string): Promise<{ status: PaymentStatus }>;
	};
}
