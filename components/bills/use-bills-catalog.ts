import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, getApi } from "../../services/api";
import type { BillsCatalog } from "../../services/api/types";

type State =
	| { status: "loading" }
	| { status: "error"; error: ApiError }
	| { status: "ready"; catalog: BillsCatalog; balanceKobo: number };

/* @info - Prices, minimums, prefixes and providers, plus the balance for the form hint. Loaded when the screen opens, never kept anywhere else. */
export function useBillsCatalog() {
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
			const [catalog, balance] = await Promise.all([
				api.bills.catalog(),
				api.account.getBalance(),
			]);
			if (mine === id.current) {
				setState({
					status: "ready",
					catalog,
					balanceKobo: balance.availableKobo,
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
