import type { TNotificationChannel, TNotificationKind } from "@clinic-queue/contracts";

export type TOutboundMessage = {
	messageId: string;
	clinicId: string;
	channel: TNotificationChannel;
	kind: TNotificationKind;
	to: string;
	body: string;
};

export const DELIVERY_STATUS = {
	SENT: "sent",
	REJECTED: "rejected",
} as const;
export type TDeliveryStatus = (typeof DELIVERY_STATUS)[keyof typeof DELIVERY_STATUS];

export type TDeliveryReceipt = {
	status: TDeliveryStatus;
	providerMessageId: string | null;
};

export type TNotifier = {
	name: string;
	send: (message: TOutboundMessage) => Promise<TDeliveryReceipt>;
};
