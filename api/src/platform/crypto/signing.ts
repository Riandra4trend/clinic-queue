import { createHmac, timingSafeEqual } from "node:crypto";
import { ERROR_CODE } from "@clinic-queue/contracts";
import type { z } from "zod";

export const TOKEN_PURPOSE = {
	STAFF_SESSION: "staff",
	PATIENT_STATUS: "status",
	CHECK_IN: "checkin",
} as const;
export type TTokenPurpose = (typeof TOKEN_PURPOSE)[keyof typeof TOKEN_PURPOSE];

export type TVerifyResult<TClaims> =
	| { ok: true; claims: TClaims; expiresAt: number }
	| { ok: false; code: typeof ERROR_CODE.TOKEN_INVALID | typeof ERROR_CODE.TOKEN_EXPIRED };

type TEnvelope = {
	p: string;
	exp: number;
	c: unknown;
};

const SEPARATOR = ".";
const MS_PER_SECOND = 1000;

const purposeKey = (secret: string, purpose: TTokenPurpose): Buffer =>
	createHmac("sha256", secret).update(`clinic-queue/${purpose}`).digest();

const signPart = (secret: string, purpose: TTokenPurpose, body: string): string =>
	createHmac("sha256", purposeKey(secret, purpose)).update(body).digest("base64url");

export const signToken = (
	secret: string,
	purpose: TTokenPurpose,
	claims: unknown,
	expiresAt: number,
): string => {
	const envelope: TEnvelope = { p: purpose, exp: Math.floor(expiresAt / MS_PER_SECOND), c: claims };
	const body = Buffer.from(JSON.stringify(envelope)).toString("base64url");
	return `${body}${SEPARATOR}${signPart(secret, purpose, body)}`;
};

const sameSignature = (expected: string, actual: string): boolean => {
	const left = Buffer.from(expected);
	const right = Buffer.from(actual);
	return left.length === right.length && timingSafeEqual(left, right);
};

const parseEnvelope = (body: string): TEnvelope | null => {
	try {
		return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TEnvelope;
	} catch {
		return null;
	}
};

export const verifyToken = <TClaims>(
	secret: string,
	purpose: TTokenPurpose,
	token: string,
	now: number,
	schema: z.ZodType<TClaims>,
): TVerifyResult<TClaims> => {
	const [body = "", signature = "", extra] = token.split(SEPARATOR);
	const invalid: TVerifyResult<TClaims> = { ok: false, code: ERROR_CODE.TOKEN_INVALID };
	if (extra !== undefined || !sameSignature(signPart(secret, purpose, body), signature)) {
		return invalid;
	}
	const envelope = parseEnvelope(body);
	const claims = schema.safeParse(envelope?.c);
	if (envelope === null || envelope.p !== purpose || !claims.success) {
		return invalid;
	}
	const expiresAt = envelope.exp * MS_PER_SECOND;
	return expiresAt <= now
		? { ok: false, code: ERROR_CODE.TOKEN_EXPIRED }
		: { ok: true, claims: claims.data, expiresAt };
};
