import { Placeholder } from "../../components/placeholder";
import { getApi } from "../../services/api";
import { useSession } from "../../stores/session";

const notices = {
	inactivity: "You were logged out after a period of inactivity.",
	unauthorized: "Your session has ended. Please log in again.",
	user: null,
} as const;

export default function Screen() {
	const signIn = useSession((s) => s.signIn);
	const notice = useSession((s) => s.notice);
	return (
		<Placeholder
			title="Log in"
			note={
				(notice && notices[notice]) ??
				"Phone, then OTP. Stub: signs in directly"
			}
			actions={[
				{
					label: "Sign in",
					onPress: async () =>
						signIn(await getApi().account.getProfile(), "mock-session-token"),
				},
			]}
		/>
	);
}
