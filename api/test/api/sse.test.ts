import {
	API_PATH,
	ERROR_CODE,
	PATIENT_PHASE,
	QUERY_PARAM,
	ROOM_ACTION_PATH,
	SSE_EVENT,
	type TDisplayView,
	type TErrorEnvelope,
	type TPatientStatusView,
	type TStaffQueueView,
} from "@clinic-queue/contracts";
import { describe, expect, it } from "vitest";
import { CHANNEL } from "../../src/realtime/broadcaster.ts";
import { walkIn } from "../helpers/flows.ts";
import { readSse } from "../helpers/sse-reader.ts";
import { createTestApp, json } from "../helpers/test-app.ts";

describe("server-sent events", (): void => {
	it("pushes a new TV snapshot to every display when a patient is called, with initials only", async (): Promise<void> => {
		const test = createTestApp();
		const clinicId = test.teratai.clinic.id;
		const roomId = test.teratai.roomIds.r1 ?? "";
		const desk = await test.login("teratai-demo", "meja");
		const doctor = await test.login("teratai-demo", "rina");
		await walkIn(test, test.teratai, desk, "r1", "Wulan Contohwati");
		const first = readSse(await test.call("GET", API_PATH.publicDisplayStream("teratai-demo"), null));
		const second = readSse(await test.call("GET", API_PATH.publicDisplayStream("teratai-demo"), null));
		const initial = await first.next();
		await second.next();
		expect(initial.event).toBe(SSE_EVENT.SNAPSHOT);
		expect(JSON.parse(initial.data).rooms[0].next[0]).toEqual({ number: "A-001", initials: "W. C." });
		await test.call("POST", API_PATH.roomAction(clinicId, roomId, ROOM_ACTION_PATH.OPEN), doctor);
		await test.call("POST", API_PATH.roomAction(clinicId, roomId, ROOM_ACTION_PATH.CALL_NEXT), doctor);
		const opened = await first.next();
		const calledOnFirst = await first.next();
		await second.next();
		const calledOnSecond = await second.next();
		const view = JSON.parse(calledOnFirst.data) as TDisplayView;
		expect(Number(opened.id)).toBeLessThan(Number(calledOnFirst.id));
		expect(view.rooms[0]?.current?.number).toBe("A-001");
		expect(calledOnSecond.data).toBe(calledOnFirst.data);
		expect(calledOnFirst.data).not.toContain("Wulan");
		expect(calledOnFirst.data).not.toContain("Contohwati");
		await first.close();
		await second.close();
	});

	it("unsubscribes a display when the viewer disconnects", async (): Promise<void> => {
		const test = createTestApp();
		const channel = CHANNEL.display(test.teratai.clinic.id);
		const stream = readSse(await test.call("GET", API_PATH.publicDisplayStream("teratai-demo"), null));
		await stream.next();
		expect(test.context.fanout.broadcaster.subscriberCount(channel)).toBe(1);
		await stream.close();
		await new Promise((resolve): void => {
			setTimeout(resolve, 20);
		});
		expect(test.context.fanout.broadcaster.subscriberCount(channel)).toBe(0);
	});

	it("streams a patient's own status and the staff view with names to signed-in staff", async (): Promise<void> => {
		const test = createTestApp();
		const clinicId = test.teratai.clinic.id;
		const roomId = test.teratai.roomIds.r2 ?? "";
		const desk = await test.login("teratai-demo", "meja");
		const doctor = await test.login("teratai-demo", "bagus");
		const ticket = await walkIn(test, test.teratai, desk, "r2", "Yusuf Contoh Siregar");
		const patient = readSse(
			await test.call("GET", `${API_PATH.STATUS_STREAM}?${QUERY_PARAM.TOKEN}=${ticket.statusToken}`, null),
		);
		const staff = readSse(await test.call("GET", API_PATH.clinicQueueStream(clinicId), desk));
		expect((JSON.parse((await patient.next()).data) as TPatientStatusView).phase).toBe(PATIENT_PHASE.WAITING);
		expect((await staff.next()).data).toContain("Yusuf Contoh Siregar");
		await test.call("POST", API_PATH.roomAction(clinicId, roomId, ROOM_ACTION_PATH.OPEN), doctor);
		await test.call("POST", API_PATH.roomAction(clinicId, roomId, ROOM_ACTION_PATH.CALL_NEXT), doctor);
		await patient.next();
		const called = JSON.parse((await patient.next()).data) as TPatientStatusView;
		expect(called.phase).toBe(PATIENT_PHASE.CALLED);
		expect(called.ticketNumber).toBe(ticket.ticketNumber);
		await staff.next();
		const staffView = JSON.parse((await staff.next()).data) as TStaffQueueView;
		expect(staffView.counts.active).toBe(1);
		await patient.close();
		await staff.close();
		const unauthenticated = await test.call("GET", API_PATH.clinicQueueStream(clinicId), null);
		expect(unauthenticated.status).toBe(401);
		expect((await json<TErrorEnvelope>(unauthenticated)).error.code).toBe(ERROR_CODE.UNAUTHENTICATED);
	});
});
