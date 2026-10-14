import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import rootPackage from "../../../package.json" with { type: "json" };
import { createLogger, LOG_LEVEL } from "../../src/platform/logger.ts";
import { maskPhone, REDACTED } from "../../src/platform/redact.ts";
import { LOG_EVENT } from "../../src/shared/log-events.ts";

const capture = (): { lines: string[]; sink: (line: string) => void } => {
	const lines: string[] = [];
	return { lines, sink: (line: string): void => void lines.push(line) };
};

describe("structured logging", (): void => {
	it("writes one JSON object per line with the version, service and request id", (): void => {
		const output = capture();
		const logger = createLogger({ environment: "test", minLevel: LOG_LEVEL.INFO, sink: output.sink }).child({
			request_id: "req_abc12345",
		});
		logger.info(LOG_EVENT.HTTP_REQUEST, { status: 200 });
		logger.debug(LOG_EVENT.HTTP_REQUEST, { status: 200 });
		expect(A.length(output.lines)).toBe(1);
		const line = JSON.parse(output.lines[0] ?? "{}");
		expect(line).toMatchObject({
			level: "info",
			service: "clinic-queue-api",
			version: rootPackage.version,
			msg: LOG_EVENT.HTTP_REQUEST,
			request_id: "req_abc12345",
			status: 200,
		});
	});

	it("redacts secrets and personal data by key and by pattern", (): void => {
		const output = capture();
		const logger = createLogger({ environment: "test", minLevel: LOG_LEVEL.DEBUG, sink: output.sink });
		logger.info(LOG_EVENT.NOTIFICATION_SENT, {
			token: "abc.def",
			pin: "246810",
			phone: "+6281200001234",
			patient_name: "Siti Contoh",
			note: "call 081200009999 or mail siti@example.com",
			nested: { authorization: "Bearer xyz" },
		});
		const text = output.lines[0] ?? "";
		expect(text).not.toMatch(/246810|081200009999|6281200001234|Siti Contoh|siti@example\.com|Bearer xyz/);
		expect(JSON.parse(text).token).toBe(REDACTED);
	});

	it("masks personal data in an error's message and in its stack trace", (): void => {
		const output = capture();
		const logger = createLogger({ environment: "test", minLevel: LOG_LEVEL.DEBUG, sink: output.sink });
		logger.error(LOG_EVENT.UNHANDLED_ERROR, { error: new Error("lookup failed for 081200007777") });
		const text = output.lines[0] ?? "";
		expect(text).not.toContain("081200007777");
		expect(JSON.parse(text).error.stack).toContain(REDACTED);
	});

	it("masks phone numbers for staff screens", (): void => {
		expect(maskPhone("+6281200001234")).toBe("+6281****234");
	});
});
