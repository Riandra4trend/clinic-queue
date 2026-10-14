import {
	API_PATH,
	ERROR_CODE,
	PRIORITY_FLAG,
	SELF_CHECK_IN_MODE,
	type TCheckInQrView,
	type TCheckInResult,
	type TErrorEnvelope,
	type TStaffQueueView,
	type TStaffTicketView,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { bookFirstSlot, patientDetails } from "../helpers/flows.ts";
import { createTestApp, json } from "../helpers/test-app.ts";

describe("check-in through the rotating desk QR code", (): void => {
	it("checks in a booked patient who proves the booking with the last four phone digits", async (): Promise<void> => {
		const test = createTestApp();
		const booking = await bookFirstSlot(test, test.teratai, "sari", "Annisa Contoh Fauzi", "081200006543");
		const desk = await test.login("teratai-demo", "meja");
		const qr = await json<TCheckInQrView>(
			await test.call("GET", API_PATH.checkInQr(test.teratai.clinic.id), desk),
		);
		const wrong = await test.call("POST", API_PATH.SELF_CHECK_IN, null, {
			mode: SELF_CHECK_IN_MODE.APPOINTMENT,
			key: qr.key,
			bookingCode: booking.bookingCode,
			phoneLast4: "0000",
		});
		expect((await json<TErrorEnvelope>(wrong)).error.code).toBe(ERROR_CODE.APPOINTMENT_NOT_FOUND);
		const right = await test.call("POST", API_PATH.SELF_CHECK_IN, null, {
			mode: SELF_CHECK_IN_MODE.APPOINTMENT,
			key: qr.key,
			bookingCode: booking.bookingCode.toLowerCase(),
			phoneLast4: "6543",
		});
		expect(right.status).toBe(201);
		expect((await json<TCheckInResult>(right)).ticketNumber).toBe("C-001");
		const again = await test.call("POST", API_PATH.SELF_CHECK_IN, null, {
			mode: SELF_CHECK_IN_MODE.APPOINTMENT,
			key: qr.key,
			bookingCode: booking.bookingCode,
			phoneLast4: "6543",
		});
		expect((await json<TErrorEnvelope>(again)).error.code).toBe(ERROR_CODE.ALREADY_CHECKED_IN);
	});

	it("rejects a QR key after it expires, so a forwarded photo stops working", async (): Promise<void> => {
		const test = createTestApp();
		const desk = await test.login("teratai-demo", "meja");
		const qr = await json<TCheckInQrView>(
			await test.call("GET", API_PATH.checkInQr(test.teratai.clinic.id), desk),
		);
		test.clock.advance(qr.expiresAt - test.clock.now() + 1);
		const late = await test.call("POST", API_PATH.SELF_CHECK_IN, null, {
			mode: SELF_CHECK_IN_MODE.WALK_IN,
			key: qr.key,
			roomId: test.teratai.roomIds.r1,
			patient: patientDetails("Bagas Contoh Nugroho", "081200001357"),
		});
		expect(late.status).toBe(401);
		expect((await json<TErrorEnvelope>(late)).error.code).toBe(ERROR_CODE.TOKEN_EXPIRED);
	});

	it("puts a desk walk-in with a priority flag ahead by the configured offset", async (): Promise<void> => {
		const test = createTestApp();
		const desk = await test.login("teratai-demo", "meja");
		const clinicId = test.teratai.clinic.id;
		const walkIn = (fullName: string, flagged: boolean): Promise<Response> =>
			test.call("POST", API_PATH.walkIns(clinicId), desk, {
				roomId: test.teratai.roomIds.r1,
				fullName,
				phone: null,
				birthYear: flagged ? 1948 : 1990,
				whatsappConsent: false,
				priority: flagged ? { flag: PRIORITY_FLAG.ELDERLY, reason: "Lansia, usia 78 tahun" } : null,
			});
		await walkIn("Citra Contoh Kurnia", false);
		await walkIn("Dinda Contoh Puspita", false);
		await walkIn("Endang Contoh Rahayu", true);
		const view = await json<TStaffQueueView>(await test.call("GET", API_PATH.clinicQueue(clinicId), desk));
		const order = A.map(
			view.rooms[0]?.waiting ?? [],
			(ticket: TStaffTicketView): string => ticket.patientName,
		);
		expect(order).toEqual(["Citra Contoh Kurnia", "Endang Contoh Rahayu", "Dinda Contoh Puspita"]);
		expect(view.rooms[0]?.waiting[1]?.flags[0]?.reason).toBe("Lansia, usia 78 tahun");
	});
});
