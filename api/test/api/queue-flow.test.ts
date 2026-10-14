import {
	API_PATH,
	APPOINTMENT_STATUS,
	NOTIFICATION_KIND,
	PATIENT_PHASE,
	QUERY_PARAM,
	QUEUE_EVENT,
	ROOM_ACTION_PATH,
	ROOM_PHASE,
	type TAppointmentView,
	type TCheckInResult,
	TICKET_ACTION_PATH,
	TICKET_STATUS,
	type TPatientStatusView,
	type TQueueEventView,
	type TReplayView,
	type TStaffQueueView,
	type TStaffRoomView,
	WAIT_BASIS,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import type { TOutboundMessage } from "../../src/notify/notifier.ts";
import { bookFirstSlot, walkIn } from "../helpers/flows.ts";
import { createTestApp, json, type TTestApp } from "../helpers/test-app.ts";

const statusOf = async (test: TTestApp, token: string): Promise<TPatientStatusView> =>
	json<TPatientStatusView>(await test.call("GET", `${API_PATH.STATUS}?${QUERY_PARAM.TOKEN}=${token}`, null));

const roomOf = (view: TStaffQueueView, roomId: string): TStaffRoomView | undefined =>
	A.find(view.rooms, (room: TStaffRoomView): boolean => room.roomId === roomId) ?? undefined;

describe("a patient's day through the API", (): void => {
	it("books, checks in at the desk, is called by the doctor and finishes", async (): Promise<void> => {
		const test = createTestApp();
		const clinicId = test.teratai.clinic.id;
		const roomId = test.teratai.roomIds.r1 ?? "";
		const booking = await bookFirstSlot(test, test.teratai, "rina", "Putri Contoh Rahayu", "081200003333");
		const desk = await test.login("teratai-demo", "meja");
		const doctor = await test.login("teratai-demo", "rina");
		const appointments = await json<readonly TAppointmentView[]>(
			await test.call("GET", API_PATH.clinicAppointments(clinicId), desk),
		);
		const appointment = A.find(
			appointments,
			(item: TAppointmentView): boolean => item.bookingCode === booking.bookingCode,
		);
		expect(appointment?.status).toBe(APPOINTMENT_STATUS.BOOKED);
		test.clock.advance(20 * 60_000);
		const checkIn = await json<TCheckInResult>(
			await test.call("POST", API_PATH.appointmentCheckIn(clinicId, appointment?.id ?? ""), desk),
		);
		expect(checkIn.ticketNumber).toBe("A-001");
		expect((await statusOf(test, booking.statusToken)).phase).toBe(PATIENT_PHASE.WAITING);
		expect((await statusOf(test, booking.statusToken)).roomPhase).toBe(ROOM_PHASE.NOT_STARTED);
		await test.call("POST", API_PATH.roomAction(clinicId, roomId, ROOM_ACTION_PATH.OPEN), doctor);
		const called = await json<TStaffQueueView>(
			await test.call("POST", API_PATH.roomAction(clinicId, roomId, ROOM_ACTION_PATH.CALL_NEXT), doctor),
		);
		expect(roomOf(called, roomId)?.active?.number).toBe("A-001");
		const patientView = await statusOf(test, booking.statusToken);
		expect(patientView.phase).toBe(PATIENT_PHASE.CALLED);
		expect(patientView.roomName).toBe("Ruang 1");
		test.clock.advance(12 * 60_000);
		const finished = await json<TStaffQueueView>(
			await test.call(
				"POST",
				API_PATH.ticketAction(clinicId, checkIn.ticketId, TICKET_ACTION_PATH.COMPLETE),
				doctor,
			),
		);
		expect(finished.counts.done).toBe(1);
		expect((await statusOf(test, booking.statusToken)).phase).toBe(PATIENT_PHASE.DONE);
		const after = await json<readonly TAppointmentView[]>(
			await test.call("GET", API_PATH.clinicAppointments(clinicId), desk),
		);
		expect(A.find(after, (item: TAppointmentView): boolean => item.id === appointment?.id)?.status).toBe(
			APPOINTMENT_STATUS.COMPLETED,
		);
		await test.context.dispatcher.drain();
		const kinds = A.map(test.sent, (message: TOutboundMessage): string => message.kind);
		expect(kinds).toEqual(expect.arrayContaining([NOTIFICATION_KIND.CHECKED_IN, NOTIFICATION_KIND.CALLED]));
	});

	it("estimates waits as a range from the doctor's recent consultations", async (): Promise<void> => {
		const test = createTestApp();
		const clinicId = test.teratai.clinic.id;
		const roomId = test.teratai.roomIds.r1 ?? "";
		const desk = await test.login("teratai-demo", "meja");
		const doctor = await test.login("teratai-demo", "rina");
		await test.call("POST", API_PATH.roomAction(clinicId, roomId, ROOM_ACTION_PATH.OPEN), doctor);
		await A.reduce(
			["Ayu Contoh", "Bayu Contoh", "Citra Contoh", "Dimas Contoh"],
			Promise.resolve(),
			async (previous: Promise<void>, name: string): Promise<void> => {
				await previous;
				await walkIn(test, test.teratai, desk, "r1", name);
			},
		);
		const view = await json<TStaffQueueView>(await test.call("GET", API_PATH.clinicQueue(clinicId), desk));
		const waiting = roomOf(view, roomId)?.waiting ?? [];
		const fourth = waiting[3];
		expect(fourth?.wait?.lowMinutes).toBeGreaterThan(0);
		expect((fourth?.wait?.highMinutes ?? 0) % 5).toBe(0);
		expect(fourth?.wait?.highMinutes).toBeGreaterThan(fourth?.wait?.lowMinutes ?? 0);
		expect(fourth?.wait?.basis).toBe(WAIT_BASIS.SCHEDULE);
	});

	it("replays the day's log to any earlier moment", async (): Promise<void> => {
		const test = createTestApp();
		const clinicId = test.teratai.clinic.id;
		const desk = await test.login("teratai-demo", "meja");
		const first = await walkIn(test, test.teratai, desk, "r2", "Eka Contoh Saputra");
		await walkIn(test, test.teratai, desk, "r2", "Fajar Contoh Hidayat");
		await test.call(
			"POST",
			API_PATH.ticketAction(clinicId, first.ticketId, TICKET_ACTION_PATH.CANCEL),
			desk,
			{
				reason: "Pasien pulang",
			},
		);
		const full = await json<TReplayView>(await test.call("GET", API_PATH.clinicReplay(clinicId), desk));
		const issued = A.filter(
			full.events,
			(event: TQueueEventView): boolean => event.type === QUEUE_EVENT.TICKET_ISSUED,
		);
		expect(A.length(issued)).toBe(2);
		const early = await json<TReplayView>(
			await test.call("GET", `${API_PATH.clinicReplay(clinicId)}?${QUERY_PARAM.SEQ}=${issued[0]?.seq}`, desk),
		);
		expect(early.queue.counts.waiting).toBe(1);
		expect(full.queue.counts.cancelled).toBe(1);
		expect(A.last(full.events)?.reason).toBe("Pasien pulang");
		expect(early.queue.rooms[1]?.waiting[0]?.status).toBe(TICKET_STATUS.WAITING);
	});
});
