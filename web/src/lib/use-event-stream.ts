import { SSE_EVENT } from "@clinic-queue/contracts";
import { useEffect, useRef, useState } from "react";
import { logger, WEB_LOG_EVENT } from "./logger.ts";

export const STREAM_STATE = {
	CONNECTING: "connecting",
	LIVE: "live",
	RECONNECTING: "reconnecting",
} as const;
export type TStreamState = (typeof STREAM_STATE)[keyof typeof STREAM_STATE];

export const useEventStream = <TView>(
	url: string | null,
	onSnapshot: (view: TView) => void,
): TStreamState => {
	const [state, setState] = useState<TStreamState>(STREAM_STATE.CONNECTING);
	const handler = useRef(onSnapshot);
	handler.current = onSnapshot;
	useEffect((): (() => void) | undefined => {
		if (url === null) {
			return undefined;
		}
		const source = new EventSource(url, { withCredentials: true });
		const onMessage = (event: MessageEvent<string>): void => {
			setState(STREAM_STATE.LIVE);
			handler.current(JSON.parse(event.data) as TView);
		};
		source.addEventListener(SSE_EVENT.SNAPSHOT, onMessage as EventListener);
		source.addEventListener(SSE_EVENT.PING, (): void => setState(STREAM_STATE.LIVE));
		source.onopen = (): void => setState(STREAM_STATE.LIVE);
		source.onerror = (): void => {
			setState(STREAM_STATE.RECONNECTING);
			logger.warn(WEB_LOG_EVENT.STREAM_ERROR, { readyState: source.readyState });
		};
		return (): void => source.close();
	}, [url]);
	return state;
};
