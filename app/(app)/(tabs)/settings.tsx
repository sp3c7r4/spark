import { Placeholder } from "../../../components/placeholder";
import { useSession } from "../../../stores/session";

export default function Settings() {
	const signOut = useSession((s) => s.signOut);
	return (
		<Placeholder
			title="Settings"
			note="Profile, PIN, transfer limit, WhatsApp, freeze account"
			actions={[{ label: "Log out", onPress: () => signOut("user") }]}
		/>
	);
}
