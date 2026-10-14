import { API_PATH, QUERY_PARAM, type TDisplayCall, type TDisplayView } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { useCallback, useEffect, useRef, useState } from "react";
import { announcementText } from "../../../lib/speech/announcement.ts";
import { type TAnnouncer, useAnnouncer } from "../../../lib/speech/use-announcer.ts";
import { type TStreamState, useEventStream } from "../../../lib/use-event-stream.ts";
import { callsToAnnounce, heardMarkOf, type THeardMark } from "../_utils/calls-to-announce.ts";

const TICK_MS = 1000;
const HIGHLIGHT_MS = 12_000;

export type TDisplayState = {
	view: TDisplayView | null;
	stream: TStreamState;
	now: number;
	highlightSeq: number | null;
	highlightedNumber: string | null;
	announcer: TAnnouncer;
};

const streamUrl = (slug: string, rooms: string | null): string =>
	G.isNullable(rooms)
		? API_PATH.publicDisplayStream(slug)
		: `${API_PATH.publicDisplayStream(slug)}?${QUERY_PARAM.ROOMS}=${rooms}`;

const highlightedNumberOf = (view: TDisplayView | null, seq: number | null): string | null =>
	G.isNullable(seq)
		? null
		: (A.find(view?.recentCalls ?? [], (call: TDisplayCall): boolean => call.seq === seq)?.number ?? null);

export const useDisplay = (slug: string, rooms: string | null): TDisplayState => {
	const [view, setView] = useState<TDisplayView | null>(null);
	const [offset, setOffset] = useState(0);
	const [now, setNow] = useState(Date.now());
	const [highlightSeq, setHighlightSeq] = useState<number | null>(null);
	const heard = useRef<THeardMark | null>(null);
	const announcer = useAnnouncer();
	const announce = useRef(announcer.announce);
	announce.current = announcer.announce;
	const onSnapshot = useCallback((next: TDisplayView): void => {
		setView(next);
		setOffset(next.now - Date.now());
		const fresh = callsToAnnounce(next, heard.current);
		heard.current = heardMarkOf(next);
		A.forEach(fresh, (call: TDisplayCall): void => {
			announce.current(announcementText(call.number, call.roomName, call.recall));
		});
		const newest = A.last(fresh);
		if (G.isNotNullable(newest)) {
			setHighlightSeq(newest.seq);
		}
	}, []);
	const stream = useEventStream<TDisplayView>(streamUrl(slug, rooms), onSnapshot);
	useEffect((): (() => void) => {
		const timer = window.setInterval((): void => setNow(Date.now() + offset), TICK_MS);
		return (): void => window.clearInterval(timer);
	}, [offset]);
	useEffect((): (() => void) | undefined => {
		if (highlightSeq === null) {
			return undefined;
		}
		const timer = window.setTimeout((): void => setHighlightSeq(null), HIGHLIGHT_MS);
		return (): void => window.clearTimeout(timer);
	}, [highlightSeq]);
	return {
		view,
		stream,
		now: now === 0 ? Date.now() : now,
		highlightSeq,
		highlightedNumber: highlightedNumberOf(view, highlightSeq),
		announcer,
	};
};
