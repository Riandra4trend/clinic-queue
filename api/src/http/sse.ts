import { SSE_EVENT } from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";
import { type SSEStreamingApi, streamSSE } from "hono/streaming";
import type { THonoContext } from "../platform/http/hono-env.ts";
import type { TLogger } from "../platform/logger.ts";
import type { TBroadcaster } from "../realtime/broadcaster.ts";
import type { TQueueChange } from "../realtime/queue-fanout.ts";
import { LOG_EVENT } from "../shared/log-events.ts";

export const HEARTBEAT_MS = 15_000;
const RETRY_MS = 3_000;
const EMPTY = "{}";

export type TSnapshotStream<TView> = {
	channel: string;
	broadcaster: TBroadcaster<TQueueChange>;
	logger: TLogger;
	initial: () => TView;
	project: (change: TQueueChange) => TView | null;
	seqOf: (view: TView) => number;
	expired?: () => boolean;
};

export const snapshotStream = <TView>(c: THonoContext, spec: TSnapshotStream<TView>): Response =>
	streamSSE(c, async (stream: SSEStreamingApi): Promise<void> => {
		let chain: Promise<void> = Promise.resolve();
		const send = (event: string, data: string, id?: string): void => {
			chain = chain
				.then(
					(): Promise<void> =>
						stream.writeSSE({ event, data, ...(G.isNullable(id) ? {} : { id }), retry: RETRY_MS }),
				)
				.catch((error: unknown): void =>
					spec.logger.debug(LOG_EVENT.SSE_SEND_FAILED, { channel: spec.channel, error }),
				);
		};
		const sendView = (view: TView): void =>
			send(SSE_EVENT.SNAPSHOT, JSON.stringify(view), String(spec.seqOf(view)));
		sendView(spec.initial());
		const unsubscribe = spec.broadcaster.subscribe(spec.channel, (change: TQueueChange): void => {
			const view = spec.project(change);
			if (G.isNotNullable(view)) {
				sendView(view);
			}
		});
		const heartbeat = setInterval((): void => {
			if (spec.expired?.() === true) {
				stream.abort();
				return;
			}
			send(SSE_EVENT.PING, EMPTY);
		}, HEARTBEAT_MS);
		spec.logger.debug(LOG_EVENT.SSE_OPENED, { channel: spec.channel });
		await new Promise<void>((resolve): void => {
			stream.onAbort((): void => resolve());
			if (stream.aborted) {
				resolve();
			}
		});
		clearInterval(heartbeat);
		unsubscribe();
		spec.logger.debug(LOG_EVENT.SSE_CLOSED, { channel: spec.channel });
	});
