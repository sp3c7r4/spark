import { Placeholder } from "../../../components/placeholder";
import { useSession } from "../../../lib/session";

export default function Settings() {
	const { signOut } = useSession();
	return (
		<Placeholder
			title="Settings"
			note="Profile, PIN, transfer limit, WhatsApp, freeze account"
			actions={[{ label: "Log out", onPress: signOut }]}
		/>
	);
}
