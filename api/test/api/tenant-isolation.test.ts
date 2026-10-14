import {
	API_PATH,
	ERROR_CODE,
	QUERY_PARAM,
	type TDisplayRoom,
	type TDisplayTicket,
	type TDisplayView,
	type TErrorEnvelope,
	TICKET_ACTION_PATH,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { CHANNEL } from "../../src/realtime/broadcaster.ts";
import type { TQueueChange } from "../../src/realtime/queue-fanout.ts";
import { bookFirstSlot, walkIn } from "../helpers/flows.ts";
import { createTestApp, json } from "../helpers/test-app.ts";

describe("tenant isolation", (): void => {
	it("refuses a session from one clinic on another clinic's routes", async (): Promise<void> => {
		const test = createTestApp();
		const tokenA = await test.login("teratai-demo", "admin");
		const responses = await Promise.all(
			A.map(
				[
					API_PATH.clinicQueue(test.cempaka.clinic.id),
					API_PATH.clinicAppointments(test.cempaka.clinic.id),
					API_PATH.outbox(test.cempaka.clinic.id),
					API_PATH.audit(test.cempaka.clinic.id),
				],
				(path: string): Promise<Response> => test.call("GET", path, tokenA),
			),
		);
		A.forEach(responses, (response: Response): void => expect(response.status).toBe(403));
		expect((await json<TErrorEnvelope>(responses[0] as Response)).error.code).toBe(ERROR_CODE.FORBIDDEN);
	});

	it("cannot reach another clinic's ticket even through its own clinic path", async (): Promise<void> => {
		const test = createTestApp();
		const deskB = await test.login("cempaka-demo", "meja");
		const ticketB = await walkIn(test, test.cempaka, deskB, "r1", "Nanda Contoh Sinaga");
		const deskA = await test.login("teratai-demo", "meja");
		const response = await test.call(
			"POST",
			API_PATH.ticketAction(test.teratai.clinic.id, ticketB.ticketId, TICKET_ACTION_PATH.CANCEL),
			deskA,
			{ reason: "Percobaan lintas klinik" },
		);
		expect(response.status).toBe(404);
		expect((await json<TErrorEnvelope>(response)).error.code).toBe(ERROR_CODE.TICKET_NOT_FOUND);
	});

	it("scopes every repository read by clinic", async (): Promise<void> => {
		const test = createTestApp();
		const bookingB = await bookFirstSlot(test, test.cempaka, "maya", "Oki Contoh Tanjung", "081200007777");
		const { appointments, patients } = test.context;
		expect(appointments.findById(test.cempaka.clinic.id, bookingB.appointmentId)).not.toBeNull();
		expect(appointments.findById(test.teratai.clinic.id, bookingB.appointmentId)).toBeNull();
		const patientId = appointments.findById(test.cempaka.clinic.id, bookingB.appointmentId)?.patientId ?? "";
		expect(patients.findById(test.teratai.clinic.id, patientId)).toBeNull();
		expect(
			test.context.doctors.findById(test.teratai.clinic.id, test.cempaka.doctorIds.maya ?? ""),
		).toBeNull();
	});

	it("keeps each clinic's public screen and stream channel to its own tickets", async (): Promise<void> => {
		const test = createTestApp();
		const deskB = await test.login("cempaka-demo", "meja");
		await walkIn(test, test.cempaka, deskB, "r1", "Rangga Contoh Lubis");
		const displayA = await json<TDisplayView>(
			await test.call("GET", API_PATH.publicDisplay("teratai-demo"), null),
		);
		const numbersA = A.flat(
			A.map(displayA.rooms, (room: TDisplayRoom): readonly string[] =>
				A.map(room.next, (ticket: TDisplayTicket): string => ticket.number),
			),
		);
		expect(numbersA).toEqual([]);
		const received: TQueueChange[] = [];
		const unsubscribe = test.context.fanout.broadcaster.subscribe(
			CHANNEL.display(test.teratai.clinic.id),
			(change: TQueueChange): void => {
				received.push(change);
			},
		);
		await walkIn(test, test.cempaka, deskB, "r1", "Sekar Contoh Hakim");
		unsubscribe();
		expect(received).toEqual([]);
	});

	it("binds a patient's status link to its clinic so a forged clinic id fails", async (): Promise<void> => {
		const test = createTestApp();
		const booking = await bookFirstSlot(test, test.teratai, "rina", "Tegar Contoh Wibowo", "081200008888");
		const [body = "", signature = ""] = booking.statusToken.split(".");
		const claims = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
		const forged = Buffer.from(
			JSON.stringify({ ...claims, c: { ...claims.c, cid: test.cempaka.clinic.id } }),
		).toString("base64url");
		const response = await test.call(
			"GET",
			`${API_PATH.STATUS}?${QUERY_PARAM.TOKEN}=${forged}.${signature}`,
			null,
		);
		expect(response.status).toBe(401);
		expect((await json<TErrorEnvelope>(response)).error.code).toBe(ERROR_CODE.TOKEN_INVALID);
	});
});
