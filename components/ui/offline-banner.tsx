import { useOnline } from "../../lib/use-online";
import { Banner } from "./banner";

/* @info - Shown across the signed-in app while the phone has no internet. Payments stay blocked by the API errors, this only explains why. */
export function OfflineBanner() {
	return useOnline() ? null : (
		<Banner
			tone="danger"
			message="You are offline. Some things will not work until you reconnect."
		/>
	);
}
