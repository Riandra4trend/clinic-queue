import { A, D } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import type { TBilingual, TCopyShape } from "../lib/copy.ts";
import { AUDIT_ACTION_LABEL, COMMAND_LABEL, EVENT_LABEL } from "./audit/message.ts";
import { COMMON_MESSAGE } from "./common/message.ts";
import { DESK_MESSAGE } from "./desk/message.ts";
import { DISPLAY_MESSAGE } from "./display/message.ts";
import { ERROR_COPY } from "./errors/message.ts";
import { INSIGHTS_MESSAGE } from "./insights/message.ts";
import {
	APPOINTMENT_STATUS_LABEL,
	FLAG_LABEL,
	ORDER_BASIS_LABEL,
	ROLE_LABEL,
	ROOM_PHASE_LABEL,
	SLOT_TYPE_LABEL,
	TICKET_STATUS_LABEL,
	WAIT_BASIS_LABEL,
	WEEKDAY_LABEL,
} from "./labels/message.ts";
import { PATIENT_MESSAGE } from "./patient/message.ts";
import { STAFF_MESSAGE } from "./staff/message.ts";

const ALL: Readonly<Record<string, TBilingual<TCopyShape>>> = {
	COMMON_MESSAGE,
	DESK_MESSAGE,
	DISPLAY_MESSAGE,
	ERROR_COPY,
	INSIGHTS_MESSAGE,
	PATIENT_MESSAGE,
	STAFF_MESSAGE,
	AUDIT_ACTION_LABEL,
	COMMAND_LABEL,
	EVENT_LABEL,
	APPOINTMENT_STATUS_LABEL,
	FLAG_LABEL,
	ORDER_BASIS_LABEL,
	ROLE_LABEL,
	ROOM_PHASE_LABEL,
	SLOT_TYPE_LABEL,
	TICKET_STATUS_LABEL,
	WAIT_BASIS_LABEL,
	WEEKDAY_LABEL,
};

const DASHES = new RegExp(`[${String.fromCharCode(0x2013, 0x2014)}]`);

const textOf = (value: unknown): string =>
	typeof value === "function" ? String(value(1, 2, 3)) : String(value);

describe("user-facing copy", (): void => {
	it("has the same keys in Bahasa Indonesia and English", (): void => {
		A.forEach(D.toPairs(ALL), ([name, copy]): void => {
			expect(
				A.sort(D.keys(copy.en), (a: string, b: string): number => a.localeCompare(b)),
				name,
			).toEqual(A.sort(D.keys(copy.id), (a: string, b: string): number => a.localeCompare(b)));
		});
	});

	it("never uses an em or en dash", (): void => {
		A.forEach(D.values(ALL), (copy: TBilingual<TCopyShape>): void => {
			A.forEach(A.concat(D.values(copy.id), D.values(copy.en)), (value: unknown): void => {
				expect(DASHES.test(textOf(value))).toBe(false);
			});
		});
	});
});
