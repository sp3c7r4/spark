import { Placeholder } from "../../components/placeholder";

export default function Screen() {
	return (
		<Placeholder
			title="Verify your identity"
			note="BVN, date of birth, consent, instant check"
			actions={[{ label: "Verify", to: "/pin" }]}
		/>
	);
}
