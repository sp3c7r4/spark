import { Placeholder } from "../../components/placeholder";

export default function Screen() {
	return (
		<Placeholder
			title="Create your PIN"
			note="4 digits, confirm, block easy PINs"
			actions={[{ label: "Continue", to: "/pin-confirm" }]}
		/>
	);
}
