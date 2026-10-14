import {
	ACTOR_TYPE,
	API_PATH,
	AUDIT_ACTION,
	QUERY_PARAM,
	type TAuditEntryView,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { AUDIT_TARGET } from "../../src/audit/audit-log.ts";
import { bookFirstSlot, walkIn } from "../helpers/flows.ts";
import { readSse } from "../helpers/sse-reader.ts";
import { createTestApp, json, type TTestApp } from "../helpers/test-app.ts";

const statusPath = (token: string): string => `${API_PATH.STATUS}?${QUERY_PARAM.TOKEN}=${token}`;

const statusViews = async (test: TTestApp): Promise<readonly TAuditEntryView[]> => {
	const admin = await test.login("teratai-demo", "admin");
	const entries = await json<readonly TAuditEntryView[]>(
		await test.call("GET", API_PATH.audit(test.teratai.clinic.id), admin),
	);
	return A.filter(entries, (entry: TAuditEntryView): boolean => entry.action === AUDIT_ACTION.STATUS_VIEWED);
};

describe("patient status views in the audit log", (): void => {
	it("records the first opening of a booking's status link once, without personal data", async (): Promise<void> => {
		const test = createTestApp();
		const booking = await bookFirstSlot(test, test.teratai, "rina", "Rani Contoh Lestari", "081200003579");
		await test.call("GET", statusPath(booking.statusToken), null);
		await test.call("GET", statusPath(booking.statusToken), null);
		const views = await statusViews(test);
		expect(A.length(views)).toBe(1);
		expect(views[0]).toMatchObject({
			actorType: ACTOR_TYPE.PATIENT,
			targetType: AUDIT_TARGET.APPOINTMENT,
			targetId: booking.appointmentId,
		});
		expect(JSON.stringify(views)).not.toMatch(/Rani|Lestari|081200003579/);
	});

	it("counts opening the live stream as a view of the ticket and does not repeat it", async (): Promise<void> => {
		const test = createTestApp();
		const desk = await test.login("teratai-demo", "meja");
		const ticket = await walkIn(test, test.teratai, desk, "r2", "Yusuf Contoh Siregar");
		const stream = readSse(
			await test.call("GET", `${API_PATH.STATUS_STREAM}?${QUERY_PARAM.TOKEN}=${ticket.statusToken}`, null),
		);
		await stream.next();
		await stream.close();
		expect(A.length(await statusViews(test))).toBe(1);
		await test.call("GET", statusPath(ticket.statusToken), null);
		const views = await statusViews(test);
		expect(A.length(views)).toBe(1);
		expect(views[0]).toMatchObject({ targetType: AUDIT_TARGET.TICKET, targetId: ticket.ticketId });
	});
});
