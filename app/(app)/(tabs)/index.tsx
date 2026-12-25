import { Placeholder } from "../../../components/placeholder";

export default function Home() {
	return (
		<Placeholder
			title="Home"
			note="Balance, last 5 transactions"
			actions={[
				{ label: "Send", to: "/send" },
				{ label: "Receive", to: "/receive" },
				{ label: "Airtime", to: "/airtime" },
				{ label: "Electricity", to: "/electricity" },
				{ label: "Activity", to: "/activity" },
			]}
		/>
	);
}
