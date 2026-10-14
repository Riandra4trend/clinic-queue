import { A, G } from "@mobily/ts-belt";
import { waitingInRoom } from "./ordering.ts";
import type { TQueueState, TTicket } from "./queue-types.ts";

export type TPlacement = {
	sortKey: number;
	orderSeq: number;
};

const after = (anchor: TTicket, freshSeq: number): TPlacement => ({
	sortKey: anchor.sortKey,
	orderSeq: freshSeq,
});

const between = (anchor: TTicket, following: TTicket, freshSeq: number): TPlacement =>
	anchor.sortKey < following.sortKey
		? after(anchor, freshSeq)
		: { sortKey: anchor.sortKey, orderSeq: (anchor.orderSeq + following.orderSeq) / 2 };

export const requeuePlacement = (state: TQueueState, ticket: TTicket, freshSeq: number): TPlacement => {
	const others = A.reject(
		waitingInRoom(state, ticket.roomId),
		(candidate: TTicket): boolean => candidate.ticketId === ticket.ticketId,
	);
	const anchorIndex = Math.min(state.policy.requeuePlaces, A.length(others)) - 1;
	const anchor = A.get(others, anchorIndex);
	const following = A.get(others, anchorIndex + 1);
	if (G.isNullable(anchor)) {
		return { sortKey: ticket.sortKey, orderSeq: ticket.orderSeq };
	}
	return G.isNullable(following) ? after(anchor, freshSeq) : between(anchor, following, freshSeq);
};
