import { useLocalSearchParams } from "expo-router";
import { TransactionScreen } from "../../../components/activity/transaction-screen";

export default function TransactionDetails() {
	const { id } = useLocalSearchParams<{ id: string | string[] }>();
	return <TransactionScreen id={id} />;
}
