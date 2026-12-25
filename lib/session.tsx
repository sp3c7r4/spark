import { createContext, type ReactNode, useContext, useState } from "react";

type Session = { signedIn: boolean; signIn: () => void; signOut: () => void };

const SessionContext = createContext<Session | null>(null);

// shortcut: in-memory stub, resets on reload; swap for backend tokens in expo-secure-store.
export function SessionProvider({ children }: { children: ReactNode }) {
	const [signedIn, setSignedIn] = useState(false);
	return (
		<SessionContext.Provider
			value={{
				signedIn,
				signIn: () => setSignedIn(true),
				signOut: () => setSignedIn(false),
			}}
		>
			{children}
		</SessionContext.Provider>
	);
}

export function useSession() {
	const ctx = useContext(SessionContext);
	if (!ctx) throw new Error("useSession must be used inside SessionProvider");
	return ctx;
}
