import { Placeholder } from "../../components/placeholder";
import { useSession } from "../../lib/session";

export default function Screen() {
	const { signIn } = useSession();
	return (
		<Placeholder
			title="Log in"
			note="Phone, then OTP. Stub: signs in directly"
			actions={[{ label: "Sign in", onPress: signIn }]}
		/>
	);
}
