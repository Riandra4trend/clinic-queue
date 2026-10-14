import { describe, expect, it } from "vitest";
import { createSerialQueue } from "./serial-queue.ts";

type TGate = {
	promise: Promise<void>;
	open: () => void;
};

const gate = (): TGate => {
	let open = (): void => undefined;
	const promise = new Promise<void>((resolve): void => {
		open = resolve;
	});
	return { promise, open };
};

describe("announcement queue", (): void => {
	it("plays announcements one at a time, in the order they arrive", async (): Promise<void> => {
		const log: string[] = [];
		const gates = new Map<string, TGate>([
			["first", gate()],
			["second", gate()],
		]);
		const queue = createSerialQueue(
			async (item: string): Promise<void> => {
				log.push(`start ${item}`);
				await gates.get(item)?.promise;
				log.push(`end ${item}`);
			},
			(): void => undefined,
		);
		queue.push("first");
		queue.push("second");
		await Promise.resolve();
		expect(log).toEqual(["start first"]);
		gates.get("first")?.open();
		gates.get("second")?.open();
		await queue.idle();
		expect(log).toEqual(["start first", "end first", "start second", "end second"]);
	});

	it("keeps going after one announcement fails", async (): Promise<void> => {
		const failures: unknown[] = [];
		const played: string[] = [];
		const queue = createSerialQueue(
			async (item: string): Promise<void> => {
				if (item === "broken") {
					throw new Error("speech engine unavailable");
				}
				played.push(item);
			},
			(error: unknown): void => {
				failures.push(error);
			},
		);
		queue.push("broken");
		queue.push("next");
		await queue.idle();
		expect(played).toEqual(["next"]);
		expect(failures).toHaveLength(1);
	});
});
