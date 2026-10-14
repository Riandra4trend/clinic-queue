import { useCallback, useEffect, useRef, useState } from "react";

const CURSOR_IDLE_MS = 4000;
const WAKE_LOCK_TYPE = "screen";

type TWakeLock = { release: () => Promise<void> };
type TWakeLockNavigator = Navigator & {
	wakeLock?: { request: (type: typeof WAKE_LOCK_TYPE) => Promise<TWakeLock> };
};

export type TKiosk = {
	cursorHidden: boolean;
	keepAwake: () => void;
	toggleFullscreen: () => void;
};

export const useKiosk = (): TKiosk => {
	const [cursorHidden, setCursorHidden] = useState(false);
	const lock = useRef<TWakeLock | null>(null);
	useEffect((): (() => void) => {
		let timer = window.setTimeout((): void => setCursorHidden(true), CURSOR_IDLE_MS);
		const onMove = (): void => {
			setCursorHidden(false);
			window.clearTimeout(timer);
			timer = window.setTimeout((): void => setCursorHidden(true), CURSOR_IDLE_MS);
		};
		window.addEventListener("pointermove", onMove);
		return (): void => {
			window.clearTimeout(timer);
			window.removeEventListener("pointermove", onMove);
			void lock.current?.release();
		};
	}, []);
	const keepAwake = useCallback((): void => {
		const wakeLock = (navigator as TWakeLockNavigator).wakeLock;
		void wakeLock
			?.request(WAKE_LOCK_TYPE)
			.then((acquired: TWakeLock): void => {
				lock.current = acquired;
			})
			.catch((): void => undefined);
	}, []);
	const toggleFullscreen = useCallback((): void => {
		if (document.fullscreenElement === null) {
			void document.documentElement.requestFullscreen().catch((): void => undefined);
		} else {
			void document.exitFullscreen();
		}
	}, []);
	return { cursorHidden, keepAwake, toggleFullscreen };
};
