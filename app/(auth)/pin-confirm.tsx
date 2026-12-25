import { Placeholder } from "../../components/placeholder";

export default function Screen() {
	return (
		<Placeholder
			title="Confirm your PIN"
			note="Enter the same PIN again"
			actions={[{ label: "Confirm", to: "/ready" }]}
		/>
	);
}
