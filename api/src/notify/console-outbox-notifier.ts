import type { TLogger } from "../platform/logger.ts";
import { maskPhone } from "../platform/redact.ts";
import { LOG_EVENT } from "../shared/log-events.ts";
import { DELIVERY_STATUS, type TDeliveryReceipt, type TNotifier, type TOutboundMessage } from "./notifier.ts";

export const CONSOLE_OUTBOX_NAME = "console-outbox";
const SIMULATED_PREFIX = "sim";

export const consoleOutboxNotifier = (logger: TLogger): TNotifier => ({
	name: CONSOLE_OUTBOX_NAME,
	send: async (message: TOutboundMessage): Promise<TDeliveryReceipt> => {
		logger.info(LOG_EVENT.NOTIFICATION_SENT, {
			adapter: CONSOLE_OUTBOX_NAME,
			channel: message.channel,
			kind: message.kind,
			message_id: message.messageId,
			clinic_id: message.clinicId,
			recipient: maskPhone(message.to),
			length: message.body.length,
		});
		return { status: DELIVERY_STATUS.SENT, providerMessageId: `${SIMULATED_PREFIX}_${message.messageId}` };
	},
});
