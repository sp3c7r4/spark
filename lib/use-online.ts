import NetInfo, { type NetInfoState } from "@react-native-community/netinfo";
import { useEffect, useState } from "react";

type Reach = Pick<NetInfoState, "isConnected" | "isInternetReachable">;

/* @info - Unknown reachability counts as online so the offline banner does not flash while the first check runs. */
export function isOnline(state: Reach): boolean {
	return state.isConnected !== false && state.isInternetReachable !== false;
}

export function useOnline(): boolean {
	const [online, setOnline] = useState(true);
	useEffect(() => NetInfo.addEventListener((s) => setOnline(isOnline(s))), []);
	return online;
}
