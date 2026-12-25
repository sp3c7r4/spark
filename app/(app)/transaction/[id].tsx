import { useLocalSearchParams } from "expo-router";
import { Placeholder } from "../../../components/placeholder";

export default function TransactionDetails() {
	const { id } = useLocalSearchParams<{ id: string }>();
	return (
		<Placeholder
			title="Transaction"
			note={`Reference ${id}: date, party, fees, status, receipt`}
		/>
	);
}
