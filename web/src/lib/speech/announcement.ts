import { A } from "@mobily/ts-belt";
import { SPEECH_MESSAGE } from "../../messages/display/speech.ts";
import { toIndonesianWords } from "./indonesian-number.ts";

const TICKET_PATTERN = /^([A-Z]+)-(\d+)$/;
const DIGITS = /\d+/g;
const PAUSE = ", ";
const LETTER_GAP = " ";

export const spokenTicket = (ticketNumber: string): string => {
	const parts = TICKET_PATTERN.exec(ticketNumber);
	if (parts === null) {
		return ticketNumber;
	}
	return `${A.join(Array.from(parts[1] ?? ""), LETTER_GAP)}${PAUSE}${toIndonesianWords(Number(parts[2]))}`;
};

export const spokenRoom = (roomName: string): string =>
	roomName.replace(DIGITS, (digits: string): string => toIndonesianWords(Number(digits)));

export const announcementText = (ticketNumber: string, roomName: string, recall: boolean): string =>
	`${recall ? SPEECH_MESSAGE.RECALL_OPENING : SPEECH_MESSAGE.OPENING}${PAUSE}${spokenTicket(ticketNumber)}. ${SPEECH_MESSAGE.DIRECTION} ${spokenRoom(roomName)}.`;
