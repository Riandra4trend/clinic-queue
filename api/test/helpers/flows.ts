import {
	API_PATH,
	QUERY_PARAM,
	type TBookingConfirmation,
	type TCheckInResult,
	type TDoctorSlotsView,
	type TPatientDetailsInput,
	type TSessionSlotsView,
	type TSlotView,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { TSeededClinic } from "../../src/seed/seed-catalog.ts";
import { json, type TTestApp } from "./test-app.ts";

export const TODAY = "2026-10-14";

export const patientDetails = (fullName: string, phone: string): TPatientDetailsInput => ({
	fullName,
	phone,
	birthYear: 1985,
	whatsappConsent: true,
});

export const availableSlots = async (
	test: TTestApp,
	clinic: TSeededClinic,
	doctorKey: string,
	date: string = TODAY,
): Promise<readonly TSlotView[]> => {
	const path = `${API_PATH.publicSlots(clinic.clinic.slug)}?${QUERY_PARAM.DOCTOR}=${clinic.doctorIds[doctorKey]}&${QUERY_PARAM.DATE}=${date}`;
	const view = await json<TDoctorSlotsView>(await test.call("GET", path, null));
	return A.filter(
		A.flat(A.map(view.sessions, (session: TSessionSlotsView): readonly TSlotView[] => session.slots)),
		(slot: TSlotView): boolean => slot.available,
	);
};

export const book = async (
	test: TTestApp,
	clinic: TSeededClinic,
	doctorKey: string,
	slotAt: number,
	fullName: string,
	phone: string,
): Promise<Response> =>
	test.call("POST", API_PATH.publicBook(clinic.clinic.slug), null, {
		doctorId: clinic.doctorIds[doctorKey],
		slotAt,
		patient: patientDetails(fullName, phone),
	});

export const bookFirstSlot = async (
	test: TTestApp,
	clinic: TSeededClinic,
	doctorKey: string,
	fullName: string,
	phone: string,
): Promise<TBookingConfirmation> => {
	const [slot] = await availableSlots(test, clinic, doctorKey);
	return json<TBookingConfirmation>(await book(test, clinic, doctorKey, slot?.slotAt ?? 0, fullName, phone));
};

export const walkIn = async (
	test: TTestApp,
	clinic: TSeededClinic,
	token: string,
	roomKey: string,
	fullName: string,
): Promise<TCheckInResult> =>
	json<TCheckInResult>(
		await test.call("POST", API_PATH.walkIns(clinic.clinic.id), token, {
			roomId: clinic.roomIds[roomKey],
			fullName,
			phone: "081200001111",
			birthYear: 1990,
			whatsappConsent: true,
			priority: null,
		}),
	);
