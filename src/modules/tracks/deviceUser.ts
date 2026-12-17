import AsyncStorage from "@react-native-async-storage/async-storage";
import { randomUUID } from "expo-crypto";

/**
 * De app heeft nog geen login. Daarom krijgt elk toestel één anonieme
 * gebruikers-id die lokaal bewaard blijft. Zo heeft elk toestel zijn eigen
 * wandelingen op het profiel.
 */
const USER_ID_KEY = "profile.userId";

let cached: Promise<string> | null = null;

export function getDeviceUserId(): Promise<string> {
	cached ??= (async () => {
		try {
			const stored = await AsyncStorage.getItem(USER_ID_KEY);
			if (stored) return stored;
		} catch {
			// Geen opslag beschikbaar: we gebruiken een id voor deze sessie.
		}

		const id = randomUUID();
		try {
			await AsyncStorage.setItem(USER_ID_KEY, id);
		} catch {
			// Id blijft dan alleen in het geheugen.
		}
		return id;
	})();

	return cached;
}
