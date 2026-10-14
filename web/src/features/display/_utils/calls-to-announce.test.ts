import type { TDisplayCall, TDisplayView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { ANNOUNCE_WINDOW_MS, callsToAnnounce, heardMarkOf } from "./calls-to-announce.ts";

const NOW = Date.parse("2026-10-14T10:30:00+07:00");
const TODAY = "2026-10-14";

const call = (seq: number, number: string, secondsAgo: number): TDisplayCall => ({
	seq,
	number,
	roomName: "Ruang 1",
	at: NOW - secondsAgo * 1000,
	recall: false,
});

const view = (seq: number, calls: readonly TDisplayCall[], serviceDate: string = TODAY): TDisplayView => ({
	clinicName: "Klinik Contoh",
	serviceDate,
	now: NOW,
	seq,
	rooms: [],
	recentCalls: calls,
});

const numbers = (calls: readonly TDisplayCall[]): readonly string[] =>
	A.map(calls, (item: TDisplayCall): string => item.number);

describe("which calls the TV announces", (): void => {
	it("stays quiet on the first snapshot, so opening the screen does not replay old calls", (): void => {
		expect(callsToAnnounce(view(40, [call(40, "A-003", 5)]), null)).toEqual([]);
	});

	it("announces every call since the last snapshot, oldest first", (): void => {
		const heard = heardMarkOf(view(40, [call(40, "A-003", 60)]));
		const next = view(43, [call(43, "B-002", 1), call(42, "A-004", 2), call(40, "A-003", 60)]);
		expect(numbers(callsToAnnounce(next, heard))).toEqual(["A-004", "B-002"]);
	});

	it("skips calls that are too old to be useful after a long reconnect", (): void => {
		const heard = heardMarkOf(view(10, []));
		const stale = call(12, "C-001", ANNOUNCE_WINDOW_MS / 1000 + 1);
		expect(numbers(callsToAnnounce(view(13, [call(13, "C-002", 3), stale]), heard))).toEqual(["C-002"]);
	});

	it("starts counting again on a new service day, when the event sequence restarts", (): void => {
		const heard = heardMarkOf(view(812, [call(810, "A-045", 600)], "2026-10-13"));
		expect(numbers(callsToAnnounce(view(4, [call(4, "A-001", 2)]), heard))).toEqual(["A-001"]);
	});
});
