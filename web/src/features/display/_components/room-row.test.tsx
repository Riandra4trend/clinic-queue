import { ROOM_PHASE, type TDisplayRoom, TICKET_STATUS } from "@clinic-queue/contracts";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LocaleProvider } from "../../../lib/locale-context.tsx";
import { RoomRow } from "./room-row.tsx";

const room = (patch: Partial<TDisplayRoom>): TDisplayRoom => ({
	roomId: "room_one",
	roomName: "Ruang 1",
	doctorName: "dr. Contoh",
	phase: ROOM_PHASE.OPEN,
	current: { number: "A-012", initials: "S. W.", status: TICKET_STATUS.CALLED, calledAt: 0, recalls: 0 },
	next: [
		{ number: "A-013", initials: "B. S." },
		{ number: "A-014", initials: "R. H." },
	],
	waitingCount: 5,
	...patch,
});

afterEach(cleanup);

describe("TV room row", (): void => {
	it("shows the called ticket, the next tickets with initials and the waiting count", (): void => {
		render(
			<LocaleProvider>
				<RoomRow room={room({})} highlighted={true} />
			</LocaleProvider>,
		);
		expect(screen.getByText("A-012")).toBeTruthy();
		expect(screen.getByText("Silakan masuk")).toBeTruthy();
		expect(screen.getByText("B. S.")).toBeTruthy();
		expect(screen.getByText("5 menunggu")).toBeTruthy();
	});

	it("says the doctor has not started instead of showing a countdown", (): void => {
		render(
			<LocaleProvider>
				<RoomRow room={room({ phase: ROOM_PHASE.NOT_STARTED, current: null })} highlighted={false} />
			</LocaleProvider>,
		);
		expect(screen.getByText("Dokter belum mulai")).toBeTruthy();
		expect(screen.queryByText("Silakan masuk")).toBeNull();
	});
});
