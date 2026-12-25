import { Placeholder } from "../../components/placeholder";

export default function Screen() {
	return (
		<Placeholder
			title="Your details"
			note="First name, last name, email"
			actions={[{ label: "Continue", to: "/identity" }]}
		/>
	);
}
