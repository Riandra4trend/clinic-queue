import {
	API_PATH,
	ERROR_CODE,
	SELF_CHECK_IN_MODE,
	type TCheckInQrView,
	type TErrorEnvelope,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import {
	BOOKING_CODE_ATTEMPTS,
	CHECK_IN_ROTATE_MS,
	QR_KEY_ATTEMPTS,
} from "../../src/appointments/self-check-in.ts";
import { bookFirstSlot } from "../helpers/flows.ts";
import { createTestApp, json, type TTestApp } from "../helpers/test-app.ts";

const NOT_FOUND = 404;
const TOO_MANY = 429;

const freshKey = async (test: TTestApp): Promise<string> => {
	const desk = await test.login("teratai-demo", "meja");
	return (
		await json<TCheckInQrView>(await test.call("GET", API_PATH.checkInQr(test.teratai.clinic.id), desk))
	).key;
};

const attempt = (test: TTestApp, key: string, bookingCode: string, phoneLast4: string): Promise<Response> =>
	test.call("POST", API_PATH.SELF_CHECK_IN, null, {
		mode: SELF_CHECK_IN_MODE.APPOINTMENT,
		key,
		bookingCode,
		phoneLast4,
	});

const statusesOf = async (responses: readonly Promise<Response>[]): Promise<readonly number[]> =>
	A.map(await Promise.all(responses), (response: Response): number => response.status);

const digits = (index: number): string => String(index).padStart(4, "0");

describe("limits on self check-in guesses", (): void => {
	it("locks a booking code after five wrong phone digits until the window passes", async (): Promise<void> => {
		const test = createTestApp();
		const booking = await bookFirstSlot(test, test.teratai, "sari", "Fitri Contoh Handayani", "081200007531");
		const key = await freshKey(test);
		const guesses = A.makeWithIndex(BOOKING_CODE_ATTEMPTS.maxFailures, (index: number): string =>
			digits(index + 1),
		);
		const wrong = await statusesOf(
			A.map(guesses, (guess: string): Promise<Response> => attempt(test, key, booking.bookingCode, guess)),
		);
		expect(wrong).toEqual(A.repeat(BOOKING_CODE_ATTEMPTS.maxFailures, NOT_FOUND));
		const locked = await attempt(test, key, booking.bookingCode, "7531");
		expect(locked.status).toBe(TOO_MANY);
		expect((await json<TErrorEnvelope>(locked)).error.code).toBe(ERROR_CODE.TOO_MANY_ATTEMPTS);
		test.clock.advance(BOOKING_CODE_ATTEMPTS.windowMs);
		const later = await attempt(test, await freshKey(test), booking.bookingCode, "7531");
		expect(later.status).toBe(201);
	});

	it("refuses a QR key after twenty wrong guesses, whichever booking codes they name", async (): Promise<void> => {
		const test = createTestApp();
		const booking = await bookFirstSlot(test, test.teratai, "rina", "Gilang Contoh Saputra", "081200008642");
		const key = await freshKey(test);
		const unknownCodes = A.makeWithIndex(
			QR_KEY_ATTEMPTS.maxFailures,
			(index: number): string => `ZZZ-${digits(index + 1)}`,
		);
		const wrong = await statusesOf(
			A.map(unknownCodes, (code: string): Promise<Response> => attempt(test, key, code, "1111")),
		);
		expect(wrong).toEqual(A.repeat(QR_KEY_ATTEMPTS.maxFailures, NOT_FOUND));
		expect((await attempt(test, key, booking.bookingCode, "8642")).status).toBe(TOO_MANY);
		test.clock.advance(CHECK_IN_ROTATE_MS);
		expect((await attempt(test, await freshKey(test), booking.bookingCode, "8642")).status).toBe(201);
	});
});
