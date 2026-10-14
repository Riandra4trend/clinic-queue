import { z } from "zod";
import { PRIORITY_FLAG, SELF_CHECK_IN_MODE, SLOT_TYPE } from "./keys.ts";

const ID_PATTERN = /^[a-z0-9_-]{4,64}$/;
const PHONE_PATTERN = /^(?:\+62|62|0)8\d{7,12}$/;
const PIN_PATTERN = /^\d{4,8}$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PREFIX_PATTERN = /^[A-HJ-NP-Z]$/;
const SLUG_PATTERN = /^[a-z0-9-]{3,48}$/;
const BOOKING_CODE_PATTERN = /^[A-Z]{3}-\d{4}$/;
const MIN_BIRTH_YEAR = 1900;
const MAX_BIRTH_YEAR = 2100;
const SEPARATORS = /[\s-]/g;

export const idSchema = z.string().regex(ID_PATTERN);
export const serviceDateSchema = z.string().regex(DATE_PATTERN);
export const phoneSchema = z
	.string()
	.transform((value: string): string => value.replace(SEPARATORS, ""))
	.pipe(z.string().regex(PHONE_PATTERN));
const nameSchema = z.string().trim().min(3).max(80);
const reasonSchema = z.string().trim().min(3).max(120);
const birthYearSchema = z.number().int().min(MIN_BIRTH_YEAR).max(MAX_BIRTH_YEAR);

export const priorityFlagSchema = z.enum([
	PRIORITY_FLAG.ELDERLY,
	PRIORITY_FLAG.PREGNANT,
	PRIORITY_FLAG.DISABILITY,
	PRIORITY_FLAG.URGENT,
]);

export const slotTypeSchema = z.enum([
	SLOT_TYPE.GENERAL,
	SLOT_TYPE.FOLLOW_UP,
	SLOT_TYPE.DENTAL,
	SLOT_TYPE.CHILD,
]);

export const queuePolicySchema = z.object({
	graceMinutes: z.number().int().min(0).max(60),
	priorityOffsetMinutes: z.object({
		[PRIORITY_FLAG.ELDERLY]: z.number().int().min(0).max(480),
		[PRIORITY_FLAG.PREGNANT]: z.number().int().min(0).max(480),
		[PRIORITY_FLAG.DISABILITY]: z.number().int().min(0).max(480),
		[PRIORITY_FLAG.URGENT]: z.number().int().min(0).max(480),
	}),
	requeuePlaces: z.number().int().min(1).max(20),
	maxRecalls: z.number().int().min(0).max(5),
	maxSkips: z.number().int().min(0).max(5),
	nearPosition: z.number().int().min(1).max(10),
});
export type TQueuePolicy = z.infer<typeof queuePolicySchema>;

export const loginSchema = z.object({
	clinicSlug: z.string().regex(SLUG_PATTERN),
	username: z.string().trim().min(2).max(40),
	pin: z.string().regex(PIN_PATTERN),
});
export type TLoginInput = z.infer<typeof loginSchema>;

export const patientDetailsSchema = z.object({
	fullName: nameSchema,
	phone: phoneSchema,
	birthYear: birthYearSchema,
	whatsappConsent: z.boolean(),
});
export type TPatientDetailsInput = z.infer<typeof patientDetailsSchema>;

export const bookingSchema = z.object({
	doctorId: idSchema,
	slotAt: z.number().int().positive(),
	patient: patientDetailsSchema,
});
export type TBookingInput = z.infer<typeof bookingSchema>;

export const flagRequestSchema = z.object({
	flag: priorityFlagSchema,
	reason: reasonSchema,
});
export type TFlagRequest = z.infer<typeof flagRequestSchema>;

export const walkInSchema = z.object({
	roomId: idSchema,
	fullName: nameSchema,
	phone: phoneSchema.nullable(),
	birthYear: birthYearSchema.nullable(),
	whatsappConsent: z.boolean(),
	priority: flagRequestSchema.nullable(),
});
export type TWalkInInput = z.infer<typeof walkInSchema>;

export const selfCheckInSchema = z.discriminatedUnion("mode", [
	z.object({
		mode: z.literal(SELF_CHECK_IN_MODE.APPOINTMENT),
		key: z.string().min(16).max(512),
		bookingCode: z.string().trim().toUpperCase().regex(BOOKING_CODE_PATTERN),
		phoneLast4: z.string().regex(/^\d{4}$/),
	}),
	z.object({
		mode: z.literal(SELF_CHECK_IN_MODE.WALK_IN),
		key: z.string().min(16).max(512),
		roomId: idSchema,
		patient: patientDetailsSchema,
	}),
]);
export type TSelfCheckInInput = z.infer<typeof selfCheckInSchema>;

export const transferSchema = z.object({
	toRoomId: idSchema,
	reason: reasonSchema,
});
export type TTransferInput = z.infer<typeof transferSchema>;

export const cancelSchema = z.object({
	reason: reasonSchema,
});
export type TCancelInput = z.infer<typeof cancelSchema>;

export const doctorCreateSchema = z.object({
	name: nameSchema,
	specialty: z.string().trim().min(3).max(60),
});
export type TDoctorCreateInput = z.infer<typeof doctorCreateSchema>;

export const roomCreateSchema = z.object({
	code: z.string().trim().min(1).max(8),
	name: z.string().trim().min(3).max(40),
	ticketPrefix: z.string().regex(PREFIX_PATTERN),
});
export type TRoomCreateInput = z.infer<typeof roomCreateSchema>;

export const scheduleCreateSchema = z
	.object({
		doctorId: idSchema,
		roomId: idSchema,
		weekday: z.number().int().min(0).max(6),
		startTime: z.string().regex(TIME_PATTERN),
		endTime: z.string().regex(TIME_PATTERN),
		slotMinutes: z.number().int().min(5).max(60),
		slotType: slotTypeSchema,
	})
	.refine((value): boolean => value.startTime < value.endTime, { path: ["endTime"] });
export type TScheduleCreateInput = z.infer<typeof scheduleCreateSchema>;

export const remindersSchema = z.object({
	date: serviceDateSchema,
});
export type TRemindersInput = z.infer<typeof remindersSchema>;
