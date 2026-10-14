import {
	API_PATH,
	ERROR_CODE,
	NOTIFICATION_KIND,
	PATIENT_PHASE,
	QUERY_PARAM,
	type TBookingConfirmation,
	type TErrorEnvelope,
	type TPatientStatusView,
	type TSlotView,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { availableSlots, book, bookFirstSlot } from "../helpers/flows.ts";
import { createTestApp, json } from "../helpers/test-app.ts";

describe("online booking", (): void => {
	it("books a free slot, removes it from availability and returns a signed status link", async (): Promise<void> => {
		const test = createTestApp();
		const before = await availableSlots(test, test.teratai, "rina");
		const slot = before[2] as TSlotView;
		const response = await book(
			test,
			test.teratai,
			"rina",
			slot.slotAt,
			"Siti Contoh Wulandari",
			"0812-0000-1234",
		);
		const confirmation = await json<TBookingConfirmation>(response);
		expect(response.status).toBe(201);
		expect(confirmation.bookingCode).toMatch(/^TRT-\d{4}$/);
		const after = await availableSlots(test, test.teratai, "rina");
		expect(A.some(after, (candidate: TSlotView): boolean => candidate.slotAt === slot.slotAt)).toBe(false);
		const status = await json<TPatientStatusView>(
			await test.call("GET", `${API_PATH.STATUS}?${QUERY_PARAM.TOKEN}=${confirmation.statusToken}`, null),
		);
		expect(status.phase).toBe(PATIENT_PHASE.BOOKED);
		expect(status.bookingCode).toBe(confirmation.bookingCode);
	});

	it("refuses a second booking for the same slot", async (): Promise<void> => {
		const test = createTestApp();
		const [slot] = await availableSlots(test, test.teratai, "bagus");
		await book(test, test.teratai, "bagus", slot?.slotAt ?? 0, "Budi Contoh Santoso", "081200005678");
		const second = await book(
			test,
			test.teratai,
			"bagus",
			slot?.slotAt ?? 0,
			"Ayu Contoh Lestari",
			"081200009876",
		);
		expect(second.status).toBe(409);
		expect((await json<TErrorEnvelope>(second)).error.code).toBe(ERROR_CODE.SLOT_UNAVAILABLE);
	});

	it("refuses times that are not a slot of the doctor's schedule", async (): Promise<void> => {
		const test = createTestApp();
		const [slot] = await availableSlots(test, test.teratai, "rina");
		const offGrid = await book(
			test,
			test.teratai,
			"rina",
			(slot?.slotAt ?? 0) + 60_000,
			"Dimas Contoh",
			"081200001212",
		);
		expect((await json<TErrorEnvelope>(offGrid)).error.code).toBe(ERROR_CODE.SLOT_UNAVAILABLE);
	});

	it("queues a WhatsApp-style confirmation without clinical details for patients who consent", async (): Promise<void> => {
		const test = createTestApp();
		const confirmation = await bookFirstSlot(
			test,
			test.teratai,
			"hendra",
			"Laras Contoh Utami",
			"081200004321",
		);
		await test.context.dispatcher.drain();
		const message = A.find(test.sent, (sent): boolean => sent.kind === NOTIFICATION_KIND.BOOKING_CONFIRMED);
		expect(message?.body).toContain(confirmation.bookingCode);
		expect(message?.body).not.toMatch(/Sp\.A|anak|Hendra/i);
		expect(message?.to).toBe("081200004321");
	});

	it("lets the patient cancel through the signed link, which frees the slot", async (): Promise<void> => {
		const test = createTestApp();
		const confirmation = await bookFirstSlot(
			test,
			test.teratai,
			"rina",
			"Gita Contoh Permana",
			"081200002468",
		);
		const cancelled = await json<TPatientStatusView>(
			await test.call("POST", API_PATH.STATUS_CANCEL, null, { token: confirmation.statusToken }),
		);
		expect(cancelled.phase).toBe(PATIENT_PHASE.CANCELLED);
		const free = await availableSlots(test, test.teratai, "rina");
		expect(A.some(free, (slot: TSlotView): boolean => slot.slotAt === confirmation.slotAt)).toBe(true);
	});
});
