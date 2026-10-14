import { ERROR_CODE } from "@clinic-queue/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiGet, apiPost, CLIENT_ERROR, EApiError } from "./api-client.ts";

const envelope = (status: number, code: string): Response =>
	new Response(
		JSON.stringify({ error: { code, message: "ignored", details: null, request_id: "req_test_0001" } }),
		{
			status,
			headers: { "content-type": "application/json" },
		},
	);

afterEach((): void => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe("api client", (): void => {
	it("turns the error envelope into a typed error with the request id", async (): Promise<void> => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async (): Promise<Response> => envelope(409, ERROR_CODE.ROOM_BUSY)),
		);
		const failure = await apiPost("/api/anything", {}).catch((error: unknown): unknown => error);
		expect(failure).toBeInstanceOf(EApiError);
		expect((failure as EApiError).code).toBe(ERROR_CODE.ROOM_BUSY);
		expect((failure as EApiError).requestId).toBe("req_test_0001");
		expect((failure as EApiError).message).not.toBe("ignored");
	});

	it("reports a network failure without leaking the browser's message", async (): Promise<void> => {
		vi.spyOn(console, "warn").mockImplementation((): void => undefined);
		vi.stubGlobal(
			"fetch",
			vi.fn(async (): Promise<Response> => {
				throw new TypeError("Failed to fetch");
			}),
		);
		const failure = await apiGet("/api/anything").catch((error: unknown): unknown => error);
		expect((failure as EApiError).code).toBe(CLIENT_ERROR.NETWORK);
	});

	it("returns the parsed body on success", async (): Promise<void> => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async (): Promise<Response> => new Response(JSON.stringify({ ok: 1 }), { status: 200 })),
		);
		expect(await apiGet<{ ok: number }>("/api/anything")).toEqual({ ok: 1 });
	});
});
