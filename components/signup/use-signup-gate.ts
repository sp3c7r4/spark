import { useSignup } from "../../stores/signup";

type Need = "phone" | "token" | "firstName";

/* @info - The one place the order of the sign-up steps is enforced. A step that opens without what the step before it collected, for example from a deep link, is sent back to the phone step by its screen. */
export function useSignupGate(need: Need): boolean {
	return useSignup((s) => s[need] !== null);
}
