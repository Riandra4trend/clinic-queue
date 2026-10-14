import type { TCheckInResult, TPriorityFlag, TStaffRoomView, TWalkInInput } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { UseMutationResult } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { useWalkIn } from "./use-desk.ts";

export const NO_PRIORITY = "";

export type TWalkInForm = {
	room: string;
	fullName: string;
	phone: string;
	birthYear: string;
	consent: boolean;
	priority: string;
	reason: string;
	setRoom: (value: string) => void;
	setFullName: (value: string) => void;
	setPhone: (value: string) => void;
	setBirthYear: (value: string) => void;
	setConsent: (value: boolean) => void;
	setPriority: (value: string) => void;
	setReason: (value: string) => void;
	submit: (event: FormEvent<HTMLFormElement>) => void;
	mutation: UseMutationResult<TCheckInResult, unknown, TWalkInInput>;
};

export const useWalkInForm = (clinicId: string, rooms: readonly TStaffRoomView[]): TWalkInForm => {
	const mutation = useWalkIn(clinicId);
	const [roomId, setRoom] = useState("");
	const [fullName, setFullName] = useState("");
	const [phone, setPhone] = useState("");
	const [birthYear, setBirthYear] = useState("");
	const [consent, setConsent] = useState(false);
	const [priority, setPriority] = useState(NO_PRIORITY);
	const [reason, setReason] = useState("");
	const room = roomId === "" ? (A.head(rooms)?.roomId ?? "") : roomId;
	const reset = (): void => {
		setFullName("");
		setPhone("");
		setBirthYear("");
		setPriority(NO_PRIORITY);
		setReason("");
	};
	const submit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		const hasPhone = phone.trim() !== "";
		mutation.mutate(
			{
				roomId: room,
				fullName,
				phone: hasPhone ? phone : null,
				birthYear: birthYear === "" ? null : Number(birthYear),
				whatsappConsent: consent && hasPhone,
				priority: priority === NO_PRIORITY ? null : { flag: priority as TPriorityFlag, reason },
			},
			{ onSuccess: reset },
		);
	};
	return {
		room,
		fullName,
		phone,
		birthYear,
		consent,
		priority,
		reason,
		setRoom,
		setFullName,
		setPhone,
		setBirthYear,
		setConsent,
		setPriority,
		setReason,
		submit,
		mutation,
	};
};
