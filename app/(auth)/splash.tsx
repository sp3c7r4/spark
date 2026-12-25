import { Placeholder } from "../../components/placeholder";

export default function Screen() {
	return (
		<Placeholder
			title="Spark"
			note="Bank like the future"
			actions={[{ label: "Get started", to: "/welcome" }]}
		/>
	);
}
