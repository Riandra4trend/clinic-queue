import {
	API_PATH,
	AUDIT_ACTION,
	ERROR_CODE,
	ROLE,
	type TAuditEntryView,
	type TErrorEnvelope,
	type TStaffSessionView,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { createTestApp, json, TEST_PIN } from "../helpers/test-app.ts";

describe("staff sign-in", (): void => {
	it("sets an HttpOnly, SameSite=Strict session cookie and returns the staff identity", async (): Promise<void> => {
		const { call } = createTestApp();
		const response = await call("POST", API_PATH.LOGIN, null, {
			clinicSlug: "teratai-demo",
			username: "meja",
			pin: TEST_PIN,
		});
		const cookie = response.headers.get("set-cookie") ?? "";
		expect(response.status).toBe(200);
		expect(cookie).toMatch(/HttpOnly/);
		expect(cookie).toMatch(/SameSite=Strict/);
		expect((await json<TStaffSessionView>(response)).staff.role).toBe(ROLE.DESK);
	});

	it("rejects a wrong PIN without saying which part was wrong, and audits the attempt", async (): Promise<void> => {
		const { call, login, teratai } = createTestApp();
		const response = await call("POST", API_PATH.LOGIN, null, {
			clinicSlug: "teratai-demo",
			username: "meja",
			pin: "000000",
		});
		expect(response.status).toBe(401);
		expect((await json<TErrorEnvelope>(response)).error.code).toBe(ERROR_CODE.INVALID_CREDENTIALS);
		const unknown = await call("POST", API_PATH.LOGIN, null, {
			clinicSlug: "teratai-demo",
			username: "nobody",
			pin: TEST_PIN,
		});
		expect((await json<TErrorEnvelope>(unknown)).error.code).toBe(ERROR_CODE.INVALID_CREDENTIALS);
		const admin = await login("teratai-demo", "admin");
		const audit = await json<readonly TAuditEntryView[]>(
			await call("GET", API_PATH.audit(teratai.clinic.id), admin),
		);
		expect(
			A.some(audit, (entry: TAuditEntryView): boolean => entry.action === AUDIT_ACTION.LOGIN_FAILED),
		).toBe(true);
	});

	it("requires a valid, unexpired session for staff endpoints", async (): Promise<void> => {
		const { call, login, clock, teratai } = createTestApp();
		expect((await call("GET", API_PATH.ME, null)).status).toBe(401);
		const token = await login("teratai-demo", "meja");
		expect((await call("GET", API_PATH.ME, token)).status).toBe(200);
		const tampered = `${token.slice(0, -2)}xx`;
		expect((await call("GET", API_PATH.clinicQueue(teratai.clinic.id), tampered)).status).toBe(401);
		clock.advance(13 * 3_600_000);
		expect((await call("GET", API_PATH.ME, token)).status).toBe(401);
	});

	it("keeps catalog changes and the audit log to the roles allowed to see them", async (): Promise<void> => {
		const { call, login, teratai } = createTestApp();
		const doctor = await login("teratai-demo", "rina");
		const forbidden = await call("POST", API_PATH.doctors(teratai.clinic.id), doctor, {
			name: "dr. Contoh Baru",
			specialty: "Dokter umum",
		});
		expect(forbidden.status).toBe(403);
		expect((await call("GET", API_PATH.audit(teratai.clinic.id), doctor)).status).toBe(403);
	});
});
