import { describe, expect, it } from "vitest";
import { createBroadcaster } from "../../src/realtime/broadcaster.ts";

describe("broadcaster", (): void => {
	it("delivers only to the channel's subscribers and stops after unsubscribe", (): void => {
		const failures: string[] = [];
		const broadcaster = createBroadcaster<number>((channel: string): void => void failures.push(channel));
		const first: number[] = [];
		const second: number[] = [];
		const stopFirst = broadcaster.subscribe("display:a", (message: number): void => void first.push(message));
		broadcaster.subscribe("display:b", (message: number): void => void second.push(message));
		expect(broadcaster.publish("display:a", 1)).toBe(1);
		stopFirst();
		expect(broadcaster.publish("display:a", 2)).toBe(0);
		expect(broadcaster.subscriberCount("display:a")).toBe(0);
		expect(first).toEqual([1]);
		expect(second).toEqual([]);
	});

	it("keeps delivering to healthy subscribers when one throws", (): void => {
		const failures: string[] = [];
		const broadcaster = createBroadcaster<string>((channel: string): void => void failures.push(channel));
		const received: string[] = [];
		broadcaster.subscribe("staff:a", (): void => {
			throw new Error("socket closed");
		});
		broadcaster.subscribe("staff:a", (message: string): void => void received.push(message));
		expect(broadcaster.publish("staff:a", "snapshot")).toBe(1);
		expect(received).toEqual(["snapshot"]);
		expect(failures).toEqual(["staff:a"]);
	});
});
