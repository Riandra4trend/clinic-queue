import {
	API_PATH,
	ROOM_ACTION_PATH,
	TICKET_ACTION_PATH,
	type TStaffQueueView,
	type TStaffRoomView,
	type TStaffSessionView,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { UseMutationResult } from "@tanstack/react-query";
import { useState } from "react";
import { readStored, STORAGE_KEY, writeStored } from "../../../../lib/storage.ts";
import { type TQueueActionInput, useQueueAction } from "../../shared/use-staff-queue.ts";

export type TDoctorRoom = {
	room: TStaffRoomView | null;
	rooms: readonly TStaffRoomView[];
	selectRoom: (roomId: string) => void;
	roomAction: (action: string) => void;
	ticketAction: (ticketId: string, action: string) => void;
	mutation: UseMutationResult<TStaffQueueView, unknown, TQueueActionInput>;
};

const preferredRoom = (
	rooms: readonly TStaffRoomView[],
	session: TStaffSessionView,
	chosen: string | null,
): TStaffRoomView | null =>
	A.find(rooms, (room: TStaffRoomView): boolean => room.roomId === chosen) ??
	A.find(
		rooms,
		(room: TStaffRoomView): boolean =>
			G.isNotNullable(room.doctorId) && room.doctorId === session.staff.doctorId,
	) ??
	A.head(rooms) ??
	null;

export const useDoctorRoom = (session: TStaffSessionView, view: TStaffQueueView | undefined): TDoctorRoom => {
	const clinicId = session.clinic.id;
	const [chosen, setChosen] = useState<string | null>(readStored(STORAGE_KEY.DOCTOR_ROOM));
	const mutation = useQueueAction(clinicId);
	const rooms = view?.rooms ?? [];
	const room = preferredRoom(rooms, session, chosen);
	return {
		room,
		rooms,
		selectRoom: (roomId: string): void => {
			writeStored(STORAGE_KEY.DOCTOR_ROOM, roomId);
			setChosen(roomId);
		},
		roomAction: (action: string): void => {
			if (room !== null) {
				mutation.mutate({ path: API_PATH.roomAction(clinicId, room.roomId, action) });
			}
		},
		ticketAction: (ticketId: string, action: string): void =>
			mutation.mutate({ path: API_PATH.ticketAction(clinicId, ticketId, action) }),
		mutation,
	};
};

export const DOCTOR_ACTION = {
	OPEN: ROOM_ACTION_PATH.OPEN,
	CLOSE: ROOM_ACTION_PATH.CLOSE,
	CALL_NEXT: ROOM_ACTION_PATH.CALL_NEXT,
	FINISH_AND_NEXT: ROOM_ACTION_PATH.COMPLETE_AND_CALL_NEXT,
	START: TICKET_ACTION_PATH.START,
	FINISH: TICKET_ACTION_PATH.COMPLETE,
	RECALL: TICKET_ACTION_PATH.RECALL,
	SKIP: TICKET_ACTION_PATH.SKIP,
	NO_SHOW: TICKET_ACTION_PATH.NO_SHOW,
} as const;
