import { parseClock, ROLE } from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import type { TAppContext } from "../app-context.ts";
import type { TClinic } from "../catalog/clinic-repo.ts";
import { hashPin } from "../platform/crypto/pin.ts";
import { ID_PREFIX } from "../platform/ids.ts";
import { DEFAULT_POLICY } from "../queue/ordering.ts";
import type { TSeedClinic, TSeedDoctor, TSeedRoom, TSeedSession, TSeedStaff } from "./seed-data.ts";

export type TSeededClinic = {
	clinic: TClinic;
	spec: TSeedClinic;
	doctorIds: Readonly<Record<string, string>>;
	roomIds: Readonly<Record<string, string>>;
	staffIds: Readonly<Record<string, string>>;
};

const insertStaff = (
	app: TAppContext,
	clinic: TClinic,
	staff: TSeedStaff,
	pinHash: string,
	doctorId: string | null,
): string => {
	const id = app.ids(ID_PREFIX.STAFF);
	app.staff.insert({
		id,
		clinicId: clinic.id,
		username: staff.username,
		displayName: staff.displayName,
		role: staff.role,
		doctorId,
		pinHash,
		createdAt: app.clock(),
	});
	return id;
};

const insertSessions = (
	app: TAppContext,
	clinic: TClinic,
	room: TSeedRoom,
	roomId: string,
	doctorId: string,
): void =>
	A.forEach(room.sessions, (session: TSeedSession): void =>
		A.forEach(session.weekdays, (weekday: number): void =>
			app.schedules.insert({
				id: app.ids(ID_PREFIX.SCHEDULE),
				clinicId: clinic.id,
				doctorId,
				roomId,
				weekday,
				startMinute: parseClock(session.start),
				endMinute: parseClock(session.end),
				slotMinutes: session.slotMinutes,
				slotType: session.slotType,
				createdAt: app.clock(),
			}),
		),
	);

export const seedClinic = (app: TAppContext, spec: TSeedClinic, pin: string): TSeededClinic => {
	const clinic: TClinic = {
		id: app.ids(ID_PREFIX.CLINIC),
		slug: spec.slug,
		code: spec.code,
		name: spec.name,
		city: spec.city,
		timezone: spec.timezone,
		policy: DEFAULT_POLICY,
	};
	app.clinics.insert({ ...clinic, createdAt: app.clock() });
	const pinHash = hashPin(pin);
	const doctorIds = D.fromPairs(
		A.map(spec.doctors, (doctor: TSeedDoctor): readonly [string, string] => {
			const id = app.ids(ID_PREFIX.DOCTOR);
			app.doctors.insert({
				id,
				clinicId: clinic.id,
				name: doctor.name,
				specialty: doctor.specialty,
				createdAt: app.clock(),
			});
			return [doctor.key, id];
		}),
	);
	const roomIds = D.fromPairs(
		A.map(spec.rooms, (room: TSeedRoom): readonly [string, string] => {
			const id = app.ids(ID_PREFIX.ROOM);
			app.rooms.insert({
				id,
				clinicId: clinic.id,
				code: room.code,
				name: room.name,
				ticketPrefix: room.prefix,
				createdAt: app.clock(),
			});
			const doctorId = G.isNullable(room.doctor) ? undefined : doctorIds[room.doctor];
			if (G.isNotNullable(doctorId)) {
				insertSessions(app, clinic, room, id, doctorId);
			}
			return [room.key, id];
		}),
	);
	const doctorStaff = A.map(spec.doctors, (doctor: TSeedDoctor): readonly [string, string] => [
		doctor.key,
		insertStaff(
			app,
			clinic,
			{ username: doctor.username, displayName: doctor.name, role: ROLE.DOCTOR },
			pinHash,
			doctorIds[doctor.key] ?? null,
		),
	]);
	const officeStaff = A.map(spec.staff, (staff: TSeedStaff): readonly [string, string] => [
		staff.role,
		insertStaff(app, clinic, staff, pinHash, null),
	]);
	return { clinic, spec, doctorIds, roomIds, staffIds: D.fromPairs(A.concat(doctorStaff, officeStaff)) };
};
