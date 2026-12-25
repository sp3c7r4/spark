import { Placeholder } from "../../components/placeholder";

export default function Screen() {
	return (
		<Placeholder
			title="Welcome to Spark"
			note="Create an account or log in"
			actions={[
				{ label: "Create account", to: "/phone" },
				{ label: "Log in", to: "/login" },
			]}
		/>
	);
}
