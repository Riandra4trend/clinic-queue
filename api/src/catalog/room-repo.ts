import type { TRoomView } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TDb } from "../platform/db/database.ts";

type TRoomRow = {
	id: string;
	code: string;
	name: string;
	ticket_prefix: string;
	active: number;
};

export type TRoomInsert = {
	id: string;
	clinicId: string;
	code: string;
	name: string;
	ticketPrefix: string;
	createdAt: number;
};

export type TRoomRepo = {
	insert: (room: TRoomInsert) => void;
	list: (clinicId: string) => readonly TRoomView[];
	findById: (clinicId: string, roomId: string) => TRoomView | null;
	prefixTaken: (clinicId: string, code: string, prefix: string) => boolean;
};

const toRoom = (row: TRoomRow): TRoomView => ({
	id: row.id,
	code: row.code,
	name: row.name,
	ticketPrefix: row.ticket_prefix,
	active: row.active === 1,
});

const SELECT = "SELECT id, code, name, ticket_prefix, active FROM rooms";

export const roomRepo = (db: TDb): TRoomRepo => ({
	insert: (room: TRoomInsert): void => {
		db.run(
			"INSERT INTO rooms (id, clinic_id, code, name, ticket_prefix, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)",
			room.id,
			room.clinicId,
			room.code,
			room.name,
			room.ticketPrefix,
			room.createdAt,
		);
	},
	list: (clinicId: string): readonly TRoomView[] =>
		A.map(db.all<TRoomRow>(`${SELECT} WHERE clinic_id = ? AND active = 1 ORDER BY code`, clinicId), toRoom),
	findById: (clinicId: string, roomId: string): TRoomView | null => {
		const row = db.get<TRoomRow>(`${SELECT} WHERE clinic_id = ? AND id = ?`, clinicId, roomId);
		return G.isNullable(row) ? null : toRoom(row);
	},
	prefixTaken: (clinicId: string, code: string, prefix: string): boolean =>
		G.isNotNullable(
			db.get<TRoomRow>(
				`${SELECT} WHERE clinic_id = ? AND (code = ? OR ticket_prefix = ?)`,
				clinicId,
				code,
				prefix,
			),
		),
});
