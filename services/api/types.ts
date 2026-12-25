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

/** Where a user's money lands. Shown on the ready screen, never kept in a store. */
export type AccountDetails = {
	accountNumber: string;
	bankName: string;
	accountName: string;
};

/* @info - Sign-up requests carry a code, BVN or PIN. They go in one request each and are never logged or echoed back in an error. */
export type VerifyOtpRequest = { phone: string; code: string };
export type VerifyBvnRequest = {
	/** The verified-phone token from `verifyOtp`. */
	token: string;
	bvn: string;
	/** ISO date, for example `1995-04-12`. */
	dateOfBirth: string;
};
export type CreateAccountRequest = {
	token: string;
	pin: string;
	idempotencyKey: string;
};

/* @info - The stored token and the PIN go in one request, are never logged, and are never echoed in an error. */
export type UnlockRequest = { token: string; pin: string };

export interface ApiClient {
	auth: {
		/** `phone` is E.164, for example `+2348035550142`. */
		requestOtp(phone: string): Promise<{ resendInSeconds: number }>;
		verifyOtp(request: VerifyOtpRequest): Promise<{ token: string }>;
		verifyBvn(request: VerifyBvnRequest): Promise<{ firstName: string }>;
		createAccount(
			request: CreateAccountRequest,
		): Promise<{ profile: Profile; sessionToken: string }>;
		/** Swaps the stored token and a PIN for a new session token. */
		unlock(
			request: UnlockRequest,
		): Promise<{ profile: Profile; sessionToken: string }>;
	};
	account: {
		getProfile(): Promise<Profile>;
		getBalance(): Promise<Balance>;
		getDetails(): Promise<AccountDetails>;
	};
	payments: {
		transfer(request: TransferRequest): Promise<PaymentResult>;
		getStatus(reference: string): Promise<{ status: PaymentStatus }>;
	};
}
