import { CLINIC_TIMEZONE, ROLE, SLOT_TYPE } from "@clinic-queue/contracts";
import type { TSeedClinic } from "./seed-types.ts";

const WEEKDAYS = [1, 2, 3, 4, 5, 6] as const;
const MON_WED_FRI_SAT = [1, 3, 5, 6] as const;

export const SEED_CLINICS: readonly TSeedClinic[] = [
	{
		slug: "teratai-demo",
		code: "TRT",
		name: "Klinik Teratai Demo",
		city: "Sleman, DI Yogyakarta",
		timezone: CLINIC_TIMEZONE.WIB,
		doctors: [
			{
				key: "rina",
				name: "dr. Rina Kusumawardani",
				specialty: "Dokter umum",
				medianMinutes: 11,
				spread: 0.32,
				username: "rina",
			},
			{
				key: "bagus",
				name: "dr. Bagus Pratama",
				specialty: "Dokter umum",
				medianMinutes: 13,
				spread: 0.38,
				username: "bagus",
			},
			{
				key: "sari",
				name: "drg. Sari Anggraini",
				specialty: "Dokter gigi",
				medianMinutes: 24,
				spread: 0.3,
				username: "sari",
			},
			{
				key: "hendra",
				name: "dr. Hendra Gunawan, Sp.A",
				specialty: "Dokter spesialis anak",
				medianMinutes: 15,
				spread: 0.35,
				username: "hendra",
			},
		],
		rooms: [
			{
				key: "r1",
				code: "R1",
				name: "Ruang 1",
				prefix: "A",
				doctor: "rina",
				walkInsPerSession: 9,
				sessions: [
					{ weekdays: WEEKDAYS, start: "08:00", end: "12:00", slotMinutes: 15, slotType: SLOT_TYPE.GENERAL },
				],
			},
			{
				key: "r2",
				code: "R2",
				name: "Ruang 2",
				prefix: "B",
				doctor: "bagus",
				walkInsPerSession: 7,
				sessions: [
					{
						weekdays: WEEKDAYS,
						start: "08:00",
						end: "12:00",
						slotMinutes: 15,
						slotType: SLOT_TYPE.FOLLOW_UP,
					},
				],
			},
			{
				key: "r3",
				code: "R3",
				name: "Ruang 3",
				prefix: "C",
				doctor: "sari",
				walkInsPerSession: 2,
				sessions: [
					{
						weekdays: MON_WED_FRI_SAT,
						start: "09:00",
						end: "13:00",
						slotMinutes: 30,
						slotType: SLOT_TYPE.DENTAL,
					},
				],
			},
			{
				key: "r4",
				code: "R4",
				name: "Ruang 4",
				prefix: "D",
				doctor: "hendra",
				walkInsPerSession: 3,
				sessions: [
					{ weekdays: WEEKDAYS, start: "09:00", end: "12:00", slotMinutes: 20, slotType: SLOT_TYPE.CHILD },
				],
			},
			{
				key: "rt",
				code: "RT",
				name: "Ruang Tindakan",
				prefix: "E",
				doctor: null,
				walkInsPerSession: 0,
				sessions: [],
			},
		],
		staff: [
			{ username: "admin", displayName: "Dewi Lestari", role: ROLE.ADMIN },
			{ username: "meja", displayName: "Rudi Hartono", role: ROLE.DESK },
		],
		lateRoomToday: "r4",
	},
	{
		slug: "cempaka-demo",
		code: "CMP",
		name: "Klinik Cempaka Demo",
		city: "Bandung, Jawa Barat",
		timezone: CLINIC_TIMEZONE.WIB,
		doctors: [
			{
				key: "maya",
				name: "dr. Maya Puspita",
				specialty: "Dokter umum",
				medianMinutes: 12,
				spread: 0.3,
				username: "maya",
			},
			{
				key: "arif",
				name: "dr. Arif Setiawan",
				specialty: "Dokter umum",
				medianMinutes: 14,
				spread: 0.36,
				username: "arif",
			},
		],
		rooms: [
			{
				key: "r1",
				code: "R1",
				name: "Ruang 1",
				prefix: "A",
				doctor: "maya",
				walkInsPerSession: 6,
				sessions: [
					{ weekdays: WEEKDAYS, start: "08:00", end: "12:00", slotMinutes: 15, slotType: SLOT_TYPE.GENERAL },
				],
			},
			{
				key: "r2",
				code: "R2",
				name: "Ruang 2",
				prefix: "B",
				doctor: "arif",
				walkInsPerSession: 5,
				sessions: [
					{ weekdays: WEEKDAYS, start: "13:00", end: "17:00", slotMinutes: 15, slotType: SLOT_TYPE.GENERAL },
				],
			},
		],
		staff: [
			{ username: "admin", displayName: "Yogi Ramadhan", role: ROLE.ADMIN },
			{ username: "meja", displayName: "Intan Maharani", role: ROLE.DESK },
		],
		lateRoomToday: null,
	},
];
