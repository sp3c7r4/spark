import { type Href, useRouter } from "expo-router";

/* @info - Back goes to the step before. If the screen was opened straight from a link there is nothing to go back to, so it goes to the given step instead. */
export function useStepBack(fallback: Href) {
	const router = useRouter();
	return () => (router.canGoBack() ? router.back() : router.replace(fallback));
}
