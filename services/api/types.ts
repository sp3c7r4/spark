export type AccountState = "active" | "frozen";

export type Profile = {
	firstName: string;
	lastName: string;
	phone: string;
	accountState: AccountState;
	/** What Spark calls the user. Chosen in Edit profile. */
	nickname?: string;
	email?: string;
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

export type ActivityKind =
	"received" | "sent" | "airtime" | "data" | "electricity";

/* @info - One line of the account's history. `amountKobo` is signed: positive is money in. */
export type ActivityItem = {
	id: string;
	kind: ActivityKind;
	/** Who or what: a person, "MTN airtime", "Ikeja Electric". */
	name: string;
	/** Free text the sender wrote, or the phone or meter the payment was for. */
	note?: string;
	amountKobo: number;
	balanceAfterKobo: number;
	status: PaymentStatus;
	/** ISO time. */
	createdAt: string;
};

/* @info - Rows come labelled from the service, because fees, stamp duty and totals are never worked out in the app. A money row holds whole kobo or a short text value such as "Free" or "44.4 kWh". */
export type PersonRow = { label: string; value: string; sub?: string };
export type MoneyRow = { label: string; kobo?: number; text?: string };
export type IdRow = {
	label: string;
	value: string;
	/** What Copy puts on the clipboard, when it differs from what is shown. */
	copyValue?: string;
};

export type TransactionDetail = ActivityItem & {
	/** For the pending and failed messages, such as "GTBank". */
	bankName?: string;
	people: PersonRow[];
	money: MoneyRow[];
	ids: IdRow[];
};

export type NotificationKind =
	"received" | "sent" | "failed" | "security" | "token" | "limit" | "welcome";

/* @info - Where a notification opens. A fixed set, so a server cannot send the app somewhere it does not know. */
export type NotificationTarget =
	{ to: "transaction"; id: string } | { to: "receive" } | { to: "settings" };

export type AppNotification = {
	id: string;
	kind: NotificationKind;
	/** The person involved, for the initials avatar. */
	name?: string;
	title: string;
	body: string;
	/** ISO time. */
	createdAt: string;
	read: boolean;
	target: NotificationTarget;
};

/* @info - Everything a bill screen shows about prices, minimums, prefixes and providers comes from here, never from the app. All money is whole kobo. */
export type NetworkId = "mtn" | "airtel" | "glo" | "t2";
export type DataPeriod = "daily" | "weekly" | "monthly";
export type DataPlan = {
	id: string;
	/** For example "3GB". */
	size: string;
	/** For example "7 days". */
	validity: string;
	period: DataPeriod;
	priceKobo: number;
};
export type BillNetwork = {
	id: NetworkId;
	name: string;
	/** First four digits of phone numbers on this network, such as "0803". */
	prefixes: string[];
	plans: DataPlan[];
};
export type BillProvider = { id: string; name: string };
export type BillsCatalog = {
	networks: BillNetwork[];
	airtime: { minKobo: number; quickKobo: number[] };
	electricity: {
		minKobo: number;
		quickKobo: number[];
		providers: BillProvider[];
	};
};

export type MeterType = "prepaid" | "postpaid";
export type BillRequest =
	| { kind: "airtime"; network: NetworkId; phone: string; amountKobo: number }
	| { kind: "data"; network: NetworkId; phone: string; planId: string }
	| {
			kind: "electricity";
			provider: string;
			meterType: MeterType;
			number: string;
			amountKobo: number;
	  };
export type BillQuote = {
	amountKobo: number;
	feeKobo: number;
	totalKobo: number;
};
/* @info - The PIN goes out in this one request, is never logged, and never comes back in a result or an error. */
export type PayBillRequest = BillRequest & {
	/** The chat turn this pays, so history shows its outcome. */
	chatTurn?: string;
	idempotencyKey: string;
	pin: string;
};
export type BillResult = {
	status: "successful" | "pending";
	/** Opens in Activity and the transaction detail. */
	transactionId: string;
	reference: string;
	/** Prepaid electricity only, 20 digits. */
	token?: string;
	units?: string;
};
export type Customer = { name: string; area: string };

/* @info - Sending to another bank. The service looks up the account name again when it pays, so a name sent by the app is never trusted. */
export type Recipient = { name: string; bank: string; number: string };
export type TransferTarget = { bank: string; number: string };
export type TransferQuote = {
	amountKobo: number;
	feeKobo: number;
	stampKobo: number;
	totalKobo: number;
	/** What is left of today's limit before this transfer. */
	remainingTodayKobo: number;
};
export type SendTransferRequest = TransferTarget & {
	/** The chat turn this pays, so history shows its outcome. */
	chatTurn?: string;
	amountKobo: number;
	note?: string;
	idempotencyKey: string;
	pin: string;
};
export type TransferResult = {
	status: "successful" | "pending";
	transactionId: string;
	reference: string;
};

/* @info - What the chat AI may hand back. A draft carries no price and no fee: the app quotes it through the normal quote calls. */
export type ChatDraft =
	| {
			kind: "transfer";
			to: Recipient;
			amountKobo: number;
			note?: string;
	  }
	| {
			kind: "bill";
			/** For example "MTN airtime". */
			title: string;
			/** For example "0803 555 0142". */
			where: string;
			request: BillRequest;
	  };
export type ChatReply = (
	| { kind: "ask"; message: string }
	| { kind: "draft"; draft: ChatDraft }
) & {
	/** Send it back with the next message so history groups them. */
	conversationId: string;
	/** Send it back on the pay call so the service can write the outcome. */
	turnId: string;
};
export type ChatSource = "text" | "voice" | "photo";
/** Written by the service from the pay result. `abandoned` is a draft nobody paid or declined. */
export type ChatOutcome =
	"asked" | "declined" | "sent" | "pending" | "failed" | "abandoned";
export type ChatTurn = {
	id: string;
	/** The sentence. A photo turn says "Photo of a bill". */
	said: string;
	source: ChatSource;
	/** The question the AI asked, if it asked one. */
	question?: string;
	outcome: ChatOutcome;
	amountKobo?: number;
	name?: string;
	transactionId?: string;
};
export type ChatSummary = {
	id: string;
	title: string;
	startedAt: string;
	outcome: ChatOutcome;
};
export type ChatConversation = {
	id: string;
	title: string;
	startedAt: string;
	turns: ChatTurn[];
};

/* @info - The daily limit and what is used of it today, in whole kobo. */
export type LimitInfo = {
	dailyKobo: number;
	usedTodayKobo: number;
	/** What the service says is still free today. Screens show this, they do not subtract. */
	remainingTodayKobo: number;
	optionsKobo: number[];
};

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
		/** Newest first. */
		getActivity(options?: { limit?: number }): Promise<ActivityItem[]>;
		/** Each takes the PIN, counts wrong ones like a payment and returns the new profile. */
		freeze(request: { pin: string }): Promise<Profile>;
		unfreeze(request: { pin: string }): Promise<Profile>;
		updateProfile(request: {
			nickname: string;
			email: string;
		}): Promise<Profile>;
		/** Fails with the rejected kind for an id it does not know. */
		getTransaction(id: string): Promise<TransactionDetail>;
	};
	transfers: {
		banks(): Promise<string[]>;
		/** Up to four, newest first. */
		recipients(): Promise<Recipient[]>;
		/** Fails with the rejected kind when the account is not known. */
		lookupAccount(target: TransferTarget): Promise<{ name: string }>;
		quote(
			request: TransferTarget & { amountKobo: number },
		): Promise<TransferQuote>;
		/** Charges once per idempotency key. A timeout may still have charged. */
		send(request: SendTransferRequest): Promise<TransferResult>;
	};
	chat: {
		/** One message in. A question or a draft payment out. Never moves money. */
		interpret(request: {
			text: string;
			conversationId?: string;
		}): Promise<ChatReply>;
		/** A voice note in, like one sent on WhatsApp. The server listens to it; the app never turns it into text. The app deletes the file after this call. */
		sendVoice(request: {
			audio: { uri: string; durationMs: number };
			conversationId?: string;
		}): Promise<ChatReply>;
		/** A photo of a bill in. A question or a bill draft out, never a transfer. */
		readBill(request: {
			image: { uri: string; width: number; height: number };
			conversationId?: string;
		}): Promise<ChatReply>;
		/** The user turned a draft down. Moves no money. */
		decline(request: { turnId: string }): Promise<void>;
		history: {
			/** Newest first, 20 a page. */
			list(request?: {
				cursor?: string;
			}): Promise<{ items: ChatSummary[]; next?: string }>;
			/** Fails with `rejected` for an id it does not know. */
			get(request: { id: string }): Promise<ChatConversation>;
			remove(request: { id: string }): Promise<void>;
			clear(): Promise<void>;
		};
	};
	limits: {
		get(): Promise<LimitInfo>;
		set(request: { dailyKobo: number; pin: string }): Promise<LimitInfo>;
	};
	bills: {
		catalog(): Promise<BillsCatalog>;
		/** Fails with the rejected kind when the number is not known. */
		lookupCustomer(request: {
			provider: string;
			meterType: MeterType;
			number: string;
		}): Promise<Customer>;
		quote(request: BillRequest): Promise<BillQuote>;
		/** Charges once per idempotency key. A timeout may still have charged. */
		pay(request: PayBillRequest): Promise<BillResult>;
	};
	notifications: {
		/** Newest first. */
		list(): Promise<AppNotification[]>;
		/** Safe to repeat. */
		markRead(id: string): Promise<void>;
		markAllRead(): Promise<void>;
	};
	payments: {
		transfer(request: TransferRequest): Promise<PaymentResult>;
		getStatus(reference: string): Promise<{ status: PaymentStatus }>;
	};
}
