export const STORAGE_KEY = {
	LOCALE: "clinic-queue.locale",
	DOCTOR_ROOM: "clinic-queue.doctor-room",
	DISPLAY_ROOMS: "clinic-queue.display-rooms",
} as const;
export type TStorageKey = (typeof STORAGE_KEY)[keyof typeof STORAGE_KEY];

export const readStored = (key: TStorageKey): string | null => {
	try {
		return window.localStorage.getItem(key);
	} catch {
		return null;
	}
};

export const writeStored = (key: TStorageKey, value: string): void => {
	try {
		window.localStorage.setItem(key, value);
	} catch {
		return;
	}
};
