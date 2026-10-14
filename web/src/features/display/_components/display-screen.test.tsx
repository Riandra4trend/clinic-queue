import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
	ROOM_PHASE,
	type TDisplayCall,
	type TDisplayRoom,
	type TDisplayView,
	TICKET_STATUS,
} from "@clinic-queue/contracts";
import { A, D } from "@mobily/ts-belt";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LocaleProvider } from "../../../lib/locale-context.tsx";
import { STREAM_STATE, type TStreamState } from "../../../lib/use-event-stream.ts";
import { contrastRatio, readColorTokens } from "../../../styles/contrast.ts";
import {
	BUILT_IN_COLOURS,
	renderedTextColours,
	type TRenderedText,
} from "../../../styles/rendered-colours.ts";
import type { TDisplayState } from "../_hooks/use-display.ts";
import type { TKiosk } from "../_hooks/use-kiosk.ts";
import { DisplayScreen } from "./display-screen.tsx";

const TV_TARGET = 7;
const UNRESOLVED = "#000000";
const NOW = Date.parse("2026-10-14T10:24:00+07:00");
const CALLED_INITIALS = "R. T.";
const TOKENS_FILE = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "styles", "tokens.css");
const palette = D.merge(readColorTokens(readFileSync(TOKENS_FILE, "utf8")), BUILT_IN_COLOURS);
const ignore = (): void => undefined;
const kiosk: TKiosk = { cursorHidden: false, keepAwake: ignore, toggleFullscreen: ignore };

const room = (roomId: string, patch: Partial<TDisplayRoom>): TDisplayRoom => ({
	roomId,
	roomName: `Ruang ${roomId}`,
	doctorName: "dr. Contoh Sintetis",
	phase: ROOM_PHASE.OPEN,
	current: null,
	next: [
		{ number: "A-020", initials: "B. S." },
		{ number: "A-021", initials: "D. W." },
	],
	waitingCount: 4,
	...patch,
});

const call = (seq: number, number: string, minutesAgo: number, recall: boolean): TDisplayCall => ({
	seq,
	number,
	roomName: "Ruang 1",
	at: NOW - minutesAgo * 60_000,
	recall,
});

const VIEW: TDisplayView = {
	clinicName: "Klinik Contoh Demo",
	serviceDate: "2026-10-14",
	now: NOW,
	seq: 120,
	rooms: [
		room("1", {
			current: {
				number: "A-017",
				initials: CALLED_INITIALS,
				status: TICKET_STATUS.CALLED,
				calledAt: NOW,
				recalls: 0,
			},
		}),
		room("2", {
			current: {
				number: "B-012",
				initials: "S. P.",
				status: TICKET_STATUS.IN_SERVICE,
				calledAt: NOW,
				recalls: 1,
			},
		}),
		room("3", { phase: ROOM_PHASE.NOT_STARTED }),
		room("4", { phase: ROOM_PHASE.CLOSED, next: [] }),
		room("5", { next: [], waitingCount: 0 }),
		room("6", {}),
	],
	recentCalls: [
		call(120, "A-017", 0, false),
		call(110, "B-012", 3, true),
		call(96, "A-016", 9, false),
		call(90, "C-004", 12, false),
		call(84, "B-011", 15, false),
	],
};

const displayState = (view: TDisplayView | null, stream: TStreamState): TDisplayState => ({
	view,
	stream,
	now: NOW,
	highlightSeq: 120,
	highlightedNumber: "A-017",
	announcer: { enabled: true, enable: ignore, disable: ignore, announce: ignore },
});

const textOnScreen = (view: TDisplayView | null, stream: TStreamState): readonly TRenderedText[] =>
	renderedTextColours(
		render(
			<LocaleProvider>
				<DisplayScreen display={displayState(view, stream)} kiosk={kiosk} started={false} onStart={ignore} />
			</LocaleProvider>,
		).container,
		palette,
	);

const ratioOf = (entry: TRenderedText): number =>
	contrastRatio(palette[entry.text ?? ""] ?? UNRESOLVED, palette[entry.background ?? ""] ?? UNRESOLVED);

const expectTvContrast = (texts: readonly TRenderedText[]): void => {
	A.forEach(texts, (entry: TRenderedText): void => {
		expect(ratioOf(entry), `"${entry.content}": ${entry.text} on ${entry.background}`).toBeGreaterThanOrEqual(
			TV_TARGET,
		);
	});
};

const shows = (texts: readonly TRenderedText[], content: string): boolean =>
	A.some(texts, (entry: TRenderedText): boolean => entry.content === content);

afterEach(cleanup);

describe("TV screen contrast as rendered", (): void => {
	it("keeps every text on the live TV, the start overlay and the language switch at 7:1", (): void => {
		const texts = textOnScreen(VIEW, STREAM_STATE.LIVE);
		expect(shows(texts, CALLED_INITIALS)).toBe(true);
		expect(shows(texts, "Mulai")).toBe(true);
		expect(shows(texts, "ID")).toBe(true);
		expectTvContrast(texts);
	});

	it("keeps the reconnecting notice and the empty screen at 7:1", (): void => {
		const reconnecting = textOnScreen(VIEW, STREAM_STATE.RECONNECTING);
		expect(shows(reconnecting, "Menyambung ulang")).toBe(true);
		expectTvContrast(reconnecting);
		cleanup();
		const empty = textOnScreen(null, STREAM_STATE.CONNECTING);
		expect(shows(empty, "Belum ada panggilan hari ini")).toBe(true);
		expectTvContrast(empty);
	});

	it("catches secondary text on the white spotlight card, which reaches only 5.69:1", (): void => {
		const { container } = render(
			<div className="bg-surface">
				<p className="text-ink-muted">{CALLED_INITIALS}</p>
			</div>,
		);
		const [initials] = renderedTextColours(container, palette);
		expect(initials).toEqual({ content: CALLED_INITIALS, text: "ink-muted", background: "surface" });
		expect(ratioOf(initials ?? { content: "", text: null, background: null })).toBeLessThan(TV_TARGET);
	});
});
