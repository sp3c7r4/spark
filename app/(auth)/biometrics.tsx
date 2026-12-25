import { Placeholder } from "../../components/placeholder";

export default function Screen() {
	return (
		<Placeholder
			title="Biometrics"
			note="Enable or skip"
			actions={[{ label: "Enable or skip", to: "/ready" }]}
		/>
	);
}
