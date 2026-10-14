import type { TActorType, TQueueEventType } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { TDb } from "../platform/db/database.ts";
import type { TQueueEvent } from "../queue/queue-types.ts";

type TEventRow = {
	seq: number;
	type: TQueueEventType;
	payload_json: string;
	actor_type: TActorType;
	actor_id: string | null;
	at: number;
};

export type TQueueEventRepo = {
	append: (
		clinicId: string,
		serviceDate: string,
		events: readonly TQueueEvent[],
		requestId: string | null,
	) => void;
	listForDay: (clinicId: string, serviceDate: string) => readonly TQueueEvent[];
};

const toEvent = (row: TEventRow): TQueueEvent =>
	({
		seq: row.seq,
		at: row.at,
		actor: { type: row.actor_type, id: row.actor_id },
		type: row.type,
		payload: JSON.parse(row.payload_json),
	}) as TQueueEvent;

export const queueEventRepo = (db: TDb): TQueueEventRepo => ({
	append: (
		clinicId: string,
		serviceDate: string,
		events: readonly TQueueEvent[],
		requestId: string | null,
	): void => {
		A.forEach(events, (event: TQueueEvent): void => {
			db.run(
				`INSERT INTO queue_events (clinic_id, service_date, seq, type, payload_json, actor_type, actor_id, at, request_id)
					VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
				clinicId,
				serviceDate,
				event.seq,
				event.type,
				JSON.stringify(event.payload),
				event.actor.type,
				event.actor.id,
				event.at,
				requestId,
			);
		});
	},
	listForDay: (clinicId: string, serviceDate: string): readonly TQueueEvent[] =>
		A.map(
			db.all<TEventRow>(
				`SELECT seq, type, payload_json, actor_type, actor_id, at FROM queue_events
					WHERE clinic_id = ? AND service_date = ? ORDER BY seq`,
				clinicId,
				serviceDate,
			),
			toEvent,
		),
});
