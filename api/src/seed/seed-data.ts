import { SLOT_TYPE, type TSlotType } from "@clinic-queue/contracts";

export { SEED_CLINICS } from "./seed-clinics.ts";
export type { TSeedClinic, TSeedDoctor, TSeedRoom, TSeedSession, TSeedStaff } from "./seed-types.ts";

export const NO_SHOW_RATE: Readonly<Record<TSlotType, number>> = {
	[SLOT_TYPE.GENERAL]: 0.11,
	[SLOT_TYPE.FOLLOW_UP]: 0.19,
	[SLOT_TYPE.DENTAL]: 0.08,
	[SLOT_TYPE.CHILD]: 0.09,
};

export const BOOKED_SHARE = 0.62;
export const FUTURE_BOOKED_SHARE = 0.55;
export const HISTORY_DAYS = 21;
export const FUTURE_DAYS = 7;
export const SEED_NUMBER = 20_261_014;

export const FIRST_NAMES: readonly string[] = [
	"Ayu",
	"Bagas",
	"Citra",
	"Dimas",
	"Eka",
	"Fajar",
	"Gita",
	"Hendra",
	"Intan",
	"Joko",
	"Kurnia",
	"Laras",
	"Maya",
	"Nanda",
	"Oki",
	"Putri",
	"Rangga",
	"Sekar",
	"Tegar",
	"Umi",
	"Vina",
	"Wahyu",
	"Yogi",
	"Zahra",
	"Rizky",
	"Annisa",
	"Bayu",
	"Dinda",
	"Galih",
	"Nurul",
	"Teguh",
	"Wulan",
	"Yusuf",
	"Fikri",
	"Salsa",
	"Arif",
	"Ratna",
	"Satria",
	"Siti",
	"Budi",
	"Endang",
	"Slamet",
	"Sumarni",
	"Suharti",
	"Mulyono",
	"Kartini",
	"Sutrisno",
	"Tuminah",
];

export const LAST_NAMES: readonly string[] = [
	"Pratama",
	"Saputra",
	"Hidayat",
	"Nugroho",
	"Kusuma",
	"Setiawan",
	"Permana",
	"Ramadhan",
	"Wibowo",
	"Hakim",
	"Lubis",
	"Siregar",
	"Harahap",
	"Sinaga",
	"Tanjung",
	"Firmansyah",
	"Maharani",
	"Anggraini",
	"Puspita",
	"Rahayu",
	"Utami",
	"Wulandari",
	"Kurniawan",
	"Gunawan",
	"Prasetyo",
	"Handayani",
	"Rosadi",
	"Fauzi",
	"Hasibuan",
	"Santoso",
];

export const PHONE_PREFIX = "+628120000";
