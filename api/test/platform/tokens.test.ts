import { ERROR_CODE, ROLE } from "@clinic-queue/contracts";
import { describe, expect, it } from "vitest";
import { createTokenService } from "../../src/auth/tokens.ts";
import { manualClock } from "../../src/platform/clock.ts";
import { hashPin, verifyPin } from "../../src/platform/crypto/pin.ts";

const SECRET = "unit-test-secret-with-enough-entropy-000000000001";
const START = Date.parse("2026-10-14T08:00:00+07:00");
const HOUR = 3_600_000;

describe("signed tokens", (): void => {
	it("round-trips claims until the expiry, then reports expiry", (): void => {
		const clock = manualClock(START);
		const tokens = createTokenService(SECRET, clock.now);
		const token = tokens.issueStatus({ cid: "cln_a", d: "2026-10-14", t: "tkt_1", a: null }, START + HOUR);
		expect(tokens.verifyStatus(token)).toEqual({
			ok: true,
			claims: { cid: "cln_a", d: "2026-10-14", t: "tkt_1", a: null },
			expiresAt: START + HOUR,
		});
		clock.advance(HOUR);
		expect(tokens.verifyStatus(token)).toEqual({ ok: false, code: ERROR_CODE.TOKEN_EXPIRED });
	});

	it("rejects a changed payload, a changed signature and a different secret", (): void => {
		const clock = manualClock(START);
		const tokens = createTokenService(SECRET, clock.now);
		const token = tokens.issueStatus({ cid: "cln_a", d: "2026-10-14", t: "tkt_1", a: null }, START + HOUR);
		const [body = "", signature = ""] = token.split(".");
		const changedBody = `${body.slice(0, -1)}${body.endsWith("A") ? "B" : "A"}.${signature}`;
		const changedSignature = `${body}.${signature.slice(0, -1)}${signature.endsWith("A") ? "B" : "A"}`;
		expect(tokens.verifyStatus(changedBody).ok).toBe(false);
		expect(tokens.verifyStatus(changedSignature).ok).toBe(false);
		expect(createTokenService(`${SECRET}-other`, clock.now).verifyStatus(token).ok).toBe(false);
		expect(tokens.verifyStatus("not-a-token").ok).toBe(false);
		expect(tokens.verifyStatus(`${token}.extra`).ok).toBe(false);
	});

	it("never accepts a token signed for another purpose", (): void => {
		const clock = manualClock(START);
		const tokens = createTokenService(SECRET, clock.now);
		const checkIn = tokens.issueCheckIn({ cid: "cln_a" }, START + HOUR);
		const staff = tokens.issueStaff({ sid: "stf_1", cid: "cln_a", r: ROLE.ADMIN }, START + HOUR);
		expect(tokens.verifyStatus(checkIn)).toEqual({ ok: false, code: ERROR_CODE.TOKEN_INVALID });
		expect(tokens.verifyStaff(checkIn).ok).toBe(false);
		expect(tokens.verifyCheckIn(staff).ok).toBe(false);
		expect(tokens.verifyStaff(staff).ok).toBe(true);
	});
});

describe("PIN hashing", (): void => {
	it("verifies the right PIN only and salts every hash", (): void => {
		const first = hashPin("246810");
		const second = hashPin("246810");
		expect(first).not.toBe(second);
		expect(verifyPin("246810", first)).toBe(true);
		expect(verifyPin("246811", first)).toBe(false);
		expect(verifyPin("246810", "plain-text")).toBe(false);
	});
});
