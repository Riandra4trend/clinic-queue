import { randomBytes } from "node:crypto";
import {
	ACTOR_TYPE,
	AUDIT_ACTION,
	AUDIT_DETAIL,
	ERROR_CODE,
	type TLoginInput,
	type TStaffSessionView,
} from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";
import { AUDIT_TARGET, type TAuditLog } from "../audit/audit-log.ts";
import { type TClinic, type TClinicRepo, toClinicSummary } from "../catalog/clinic-repo.ts";
import { type TStaffRecord, type TStaffRepo, toStaffIdentity } from "../catalog/staff-repo.ts";
import type { TClock } from "../platform/clock.ts";
import { hashPin, verifyPin } from "../platform/crypto/pin.ts";
import { appError } from "../platform/errors.ts";
import type { TTokenService } from "./tokens.ts";

export const SESSION_HOURS = 12;
const MS_PER_HOUR = 3_600_000;

export type TStaffSession = {
	staff: TStaffRecord;
	clinic: TClinic;
	expiresAt: number;
};

export type TLoginResult = {
	view: TStaffSessionView;
	token: string;
	expiresAt: number;
};

export type TAuthService = {
	login: (input: TLoginInput, requestId: string | null) => TLoginResult;
	resolve: (token: string) => TStaffSession;
	view: (session: TStaffSession) => TStaffSessionView;
};

export type TAuthDeps = {
	clinics: TClinicRepo;
	staff: TStaffRepo;
	tokens: TTokenService;
	audit: TAuditLog;
	clock: TClock;
};

let decoy: string | null = null;
const DECOY_PIN_BYTES = 6;

const decoyHash = (): string => {
	decoy ??= hashPin(randomBytes(DECOY_PIN_BYTES).toString("hex"));
	return decoy;
};

const sessionView = (staff: TStaffRecord, clinic: TClinic): TStaffSessionView => ({
	staff: toStaffIdentity(staff),
	clinic: toClinicSummary(clinic),
});

export const createAuthService = (deps: TAuthDeps): TAuthService => ({
	login: (input: TLoginInput, requestId: string | null): TLoginResult => {
		const clinic = deps.clinics.findBySlug(input.clinicSlug);
		const staff = G.isNullable(clinic)
			? null
			: deps.staff.findByUsername(clinic.id, input.username.toLowerCase());
		const valid = verifyPin(input.pin, staff?.pinHash ?? decoyHash()) && G.isNotNullable(staff);
		if (G.isNullable(clinic) || G.isNullable(staff) || !valid) {
			if (G.isNotNullable(clinic)) {
				deps.audit.record({
					clinicId: clinic.id,
					actor: { type: ACTOR_TYPE.STAFF, id: staff?.id ?? null },
					action: AUDIT_ACTION.LOGIN_FAILED,
					targetType: AUDIT_TARGET.STAFF,
					targetId: staff?.id ?? null,
					requestId,
					details: {},
				});
			}
			throw appError(ERROR_CODE.INVALID_CREDENTIALS);
		}
		const expiresAt = deps.clock() + SESSION_HOURS * MS_PER_HOUR;
		deps.audit.record({
			clinicId: clinic.id,
			actor: { type: ACTOR_TYPE.STAFF, id: staff.id },
			action: AUDIT_ACTION.LOGIN,
			targetType: AUDIT_TARGET.STAFF,
			targetId: staff.id,
			requestId,
			details: { [AUDIT_DETAIL.ROLE]: staff.role },
		});
		return {
			view: sessionView(staff, clinic),
			token: deps.tokens.issueStaff({ sid: staff.id, cid: clinic.id, r: staff.role }, expiresAt),
			expiresAt,
		};
	},
	resolve: (token: string): TStaffSession => {
		const verified = deps.tokens.verifyStaff(token);
		if (!verified.ok) {
			throw appError(ERROR_CODE.UNAUTHENTICATED);
		}
		const clinic = deps.clinics.findById(verified.claims.cid);
		const staff = G.isNullable(clinic) ? null : deps.staff.findById(clinic.id, verified.claims.sid);
		if (G.isNullable(clinic) || G.isNullable(staff)) {
			throw appError(ERROR_CODE.UNAUTHENTICATED);
		}
		return { staff, clinic, expiresAt: verified.expiresAt };
	},
	view: (session: TStaffSession): TStaffSessionView => sessionView(session.staff, session.clinic),
});
