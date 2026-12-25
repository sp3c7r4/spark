import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, getApi } from "../../services/api";
import type { LimitInfo, Recipient } from "../../services/api/types";

type State =
	| { status: "loading" }
	| { status: "error"; error: ApiError }
	| {
			status: "ready";
			balanceKobo: number;
			recipients: Recipient[];
			banks: string[];
			limit: LimitInfo;
	  };

/* @info - What the Send form shows before the user types: the balance, recent people, the banks and what is left of today's limit. All from the service. */
export function useSendData() {
	const [state, setState] = useState<State>({ status: "loading" });
	const id = useRef(0);
	useEffect(
		() => () => {
			id.current += 1;
		},
		[],
	);
	const load = useCallback(async () => {
		const mine = ++id.current;
		setState({ status: "loading" });
		try {
			const api = getApi();
			const [balance, recipients, banks, limit] = await Promise.all([
				api.account.getBalance(),
				api.transfers.recipients(),
				api.transfers.banks(),
				api.limits.get(),
			]);
			if (mine === id.current) {
				setState({
					status: "ready",
					balanceKobo: balance.availableKobo,
					recipients,
					banks,
					limit,
				});
			}
		} catch (e) {
			if (mine === id.current) {
				setState({
					status: "error",
					error: e instanceof ApiError ? e : new ApiError("unknown"),
				});
			}
		}
	}, []);
	useEffect(() => {
		void load();
	}, [load]);
	return { state, retry: load };
}
