import { A } from "@mobily/ts-belt";
import type { TClock } from "../platform/clock.ts";
import type { TLogger } from "../platform/logger.ts";
import { LOG_EVENT } from "../shared/log-events.ts";
import { DELIVERY_STATUS, type TNotifier } from "./notifier.ts";
import type { TOutboxMessage, TOutboxRepo } from "./outbox-repo.ts";

const BATCH_SIZE = 50;

export type TDispatcher = {
	drain: () => Promise<number>;
	schedule: () => void;
	stop: () => Promise<void>;
};

export const createDispatcher = (
	outbox: TOutboxRepo,
	notifier: TNotifier,
	clock: TClock,
	logger: TLogger,
): TDispatcher => {
	let running: Promise<number> | null = null;
	let scheduled = false;
	let stopped = false;
	const deliver = async (message: TOutboxMessage): Promise<boolean> => {
		try {
			const receipt = await notifier.send({
				messageId: message.id,
				clinicId: message.clinicId,
				channel: message.channel,
				kind: message.kind,
				to: message.toPhone,
				body: message.body,
			});
			if (receipt.status === DELIVERY_STATUS.SENT) {
				outbox.markSent(message.id, clock());
				return true;
			}
			outbox.markFailed(message.id);
			return false;
		} catch (error) {
			outbox.markFailed(message.id);
			logger.warn(LOG_EVENT.NOTIFICATION_FAILED, { message_id: message.id, adapter: notifier.name, error });
			return false;
		}
	};
	const drainOnce = async (sentSoFar: number): Promise<number> => {
		const batch = outbox.pending(BATCH_SIZE);
		const results = await Promise.all(A.map(batch, deliver));
		const sent = sentSoFar + A.length(A.filter(results, (delivered: boolean): boolean => delivered));
		return A.length(batch) < BATCH_SIZE || stopped ? sent : drainOnce(sent);
	};
	const drain = (): Promise<number> => {
		if (stopped) {
			return Promise.resolve(0);
		}
		running ??= drainOnce(0).finally((): void => {
			running = null;
		});
		return running;
	};
	return {
		drain,
		schedule: (): void => {
			if (scheduled || stopped) {
				return;
			}
			scheduled = true;
			setImmediate((): void => {
				scheduled = false;
				void drain();
			});
		},
		stop: async (): Promise<void> => {
			stopped = true;
			await running;
		},
	};
};
