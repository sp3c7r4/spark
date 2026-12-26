import { useLocalSearchParams } from "expo-router";
import { HistoryConversationScreen } from "../../../components/chat/history-conversation";

export default function ChatHistoryConversation() {
	const { id } = useLocalSearchParams<{ id: string | string[] }>();
	return <HistoryConversationScreen id={id} />;
}
