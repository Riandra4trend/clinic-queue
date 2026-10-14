import { ROLE } from "@clinic-queue/contracts";
import { z } from "zod";
import type { TClock } from "../platform/clock.ts";
import { signToken, TOKEN_PURPOSE, type TVerifyResult, verifyToken } from "../platform/crypto/signing.ts";

const statusClaimsSchema = z.object({
	cid: z.string(),
	d: z.string(),
	t: z.string().nullable(),
	a: z.string().nullable(),
});
export type TStatusClaims = z.infer<typeof statusClaimsSchema>;

const staffClaimsSchema = z.object({
	sid: z.string(),
	cid: z.string(),
	r: z.enum([ROLE.ADMIN, ROLE.DESK, ROLE.DOCTOR]),
});
export type TStaffClaims = z.infer<typeof staffClaimsSchema>;

const checkInClaimsSchema = z.object({
	cid: z.string(),
});
export type TCheckInClaims = z.infer<typeof checkInClaimsSchema>;

export type TTokenService = {
	issueStatus: (claims: TStatusClaims, expiresAt: number) => string;
	verifyStatus: (token: string) => TVerifyResult<TStatusClaims>;
	issueStaff: (claims: TStaffClaims, expiresAt: number) => string;
	verifyStaff: (token: string) => TVerifyResult<TStaffClaims>;
	issueCheckIn: (claims: TCheckInClaims, expiresAt: number) => string;
	verifyCheckIn: (token: string) => TVerifyResult<TCheckInClaims>;
};

export const createTokenService = (secret: string, clock: TClock): TTokenService => ({
	issueStatus: (claims: TStatusClaims, expiresAt: number): string =>
		signToken(secret, TOKEN_PURPOSE.PATIENT_STATUS, claims, expiresAt),
	verifyStatus: (token: string): TVerifyResult<TStatusClaims> =>
		verifyToken(secret, TOKEN_PURPOSE.PATIENT_STATUS, token, clock(), statusClaimsSchema),
	issueStaff: (claims: TStaffClaims, expiresAt: number): string =>
		signToken(secret, TOKEN_PURPOSE.STAFF_SESSION, claims, expiresAt),
	verifyStaff: (token: string): TVerifyResult<TStaffClaims> =>
		verifyToken(secret, TOKEN_PURPOSE.STAFF_SESSION, token, clock(), staffClaimsSchema),
	issueCheckIn: (claims: TCheckInClaims, expiresAt: number): string =>
		signToken(secret, TOKEN_PURPOSE.CHECK_IN, claims, expiresAt),
	verifyCheckIn: (token: string): TVerifyResult<TCheckInClaims> =>
		verifyToken(secret, TOKEN_PURPOSE.CHECK_IN, token, clock(), checkInClaimsSchema),
});
