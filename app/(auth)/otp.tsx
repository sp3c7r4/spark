import { Placeholder } from "../../components/placeholder";

export default function Screen() {
	return (
		<Placeholder
			title="Enter the code"
			note="6 digits, 5-minute expiry, 3 attempts, resend"
			actions={[{ label: "Verify", to: "/identity" }]}
		/>
	);
}
