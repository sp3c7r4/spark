import { Placeholder } from "../../components/placeholder";
import { getApi } from "../../services/api";
import { useSession } from "../../stores/session";

export default function Screen() {
	const signIn = useSession((s) => s.signIn);
	return (
		<Placeholder
			title="You're all set"
			note="Account number, bank, account name, copy"
			actions={[
				{
					label: "Go to Home",
					onPress: async () =>
						signIn(await getApi().account.getProfile(), "mock-session-token"),
				},
			]}
		/>
	);
}
