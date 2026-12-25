import { Placeholder } from "../../components/placeholder";

export default function Screen() {
	return (
		<Placeholder
			title="Your phone number"
			note="Number, terms and privacy consent, send OTP"
			actions={[{ label: "Send OTP", to: "/otp" }]}
		/>
	);
}
