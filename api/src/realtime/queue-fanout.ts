import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TQueueState } from "../queue/queue-types.ts";
import { CHANNEL, type TBroadcaster } from "./broadcaster.ts";

export type TQueueChange = {
	clinic: TClinic;
	state: TQueueState;
};

export type TQueueFanout = {
	publish: (clinic: TClinic, state: TQueueState) => number;
	broadcaster: TBroadcaster<TQueueChange>;
};

export const createQueueFanout = (broadcaster: TBroadcaster<TQueueChange>): TQueueFanout => ({
	broadcaster,
	publish: (clinic: TClinic, state: TQueueState): number => {
		const change: TQueueChange = { clinic, state };
		return (
			broadcaster.publish(CHANNEL.display(clinic.id), change) +
			broadcaster.publish(CHANNEL.staff(clinic.id), change) +
			broadcaster.publish(CHANNEL.patient(clinic.id), change)
		);
	},
});
