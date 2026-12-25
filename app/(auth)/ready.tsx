import { Placeholder } from "../../components/placeholder";
import { useSession } from "../../lib/session";

export default function Screen() {
	const { signIn } = useSession();
	return (
		<Placeholder
			title="You're all set"
			note="Account number, bank, account name, copy"
			actions={[{ label: "Go to Home", onPress: signIn }]}
		/>
	);
}
