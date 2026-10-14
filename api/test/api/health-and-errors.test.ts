import {
	API_PATH,
	ERROR_CODE,
	HEADER,
	HEALTH_STATUS,
	type TErrorEnvelope,
	type THealthView,
} from "@clinic-queue/contracts";
import { describe, expect, it } from "vitest";
import rootPackage from "../../../package.json" with { type: "json" };
import { createTestApp, json } from "../helpers/test-app.ts";

describe("health and the error envelope", (): void => {
	it("serves the product version from the root package.json", async (): Promise<void> => {
		const { call } = createTestApp();
		const response = await call("GET", API_PATH.HEALTH, null);
		const body = await json<THealthView>(response);
		expect(response.status).toBe(200);
		expect(body.status).toBe(HEALTH_STATUS.OK);
		expect(body.version).toBe(rootPackage.version);
	});

	it("answers unknown routes with the error envelope and echoes the request id", async (): Promise<void> => {
		const { app } = createTestApp();
		const response = await app.request("/api/nothing-here", {
			headers: { [HEADER.REQUEST_ID]: "req_test_12345" },
		});
		const body = await json<TErrorEnvelope>(response);
		expect(response.status).toBe(404);
		expect(body.error).toEqual({
			code: ERROR_CODE.NOT_FOUND,
			message: expect.any(String),
			details: null,
			request_id: "req_test_12345",
		});
		expect(response.headers.get(HEADER.REQUEST_ID)).toBe("req_test_12345");
	});

	it("reports validation failures field by field", async (): Promise<void> => {
		const { call } = createTestApp();
		const response = await call("POST", API_PATH.LOGIN, null, {
			clinicSlug: "teratai-demo",
			username: "x",
			pin: "12",
		});
		const body = await json<TErrorEnvelope>(response);
		expect(response.status).toBe(422);
		expect(body.error.code).toBe(ERROR_CODE.VALIDATION_ERROR);
		expect(body.error.details).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ loc: "pin" }),
				expect.objectContaining({ loc: "username" }),
			]),
		);
	});

	it("never leaks internal error text to the client", async (): Promise<void> => {
		const { app, context } = createTestApp();
		context.db.close();
		const response = await app.request(API_PATH.PUBLIC_CLINICS);
		const body = await json<TErrorEnvelope>(response);
		expect(response.status).toBe(500);
		expect(body.error.code).toBe(ERROR_CODE.INTERNAL_ERROR);
		expect(JSON.stringify(body)).not.toMatch(/sqlite|database|statement/i);
	});
});
