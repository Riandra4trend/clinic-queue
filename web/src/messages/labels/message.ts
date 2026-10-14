import {
	APPOINTMENT_STATUS,
	ORDER_BASIS,
	PRIORITY_FLAG,
	ROLE,
	ROOM_PHASE,
	SLOT_TYPE,
	TICKET_STATUS,
	WAIT_BASIS,
} from "@clinic-queue/contracts";
import { bilingual } from "../../lib/copy.ts";

export const TICKET_STATUS_LABEL = bilingual(
	{
		[TICKET_STATUS.WAITING]: "Menunggu",
		[TICKET_STATUS.CALLED]: "Dipanggil",
		[TICKET_STATUS.IN_SERVICE]: "Diperiksa",
		[TICKET_STATUS.DONE]: "Selesai",
		[TICKET_STATUS.NO_SHOW]: "Tidak hadir",
		[TICKET_STATUS.CANCELLED]: "Batal",
		[TICKET_STATUS.UNSERVED]: "Tidak terlayani",
	},
	{
		[TICKET_STATUS.WAITING]: "Waiting",
		[TICKET_STATUS.CALLED]: "Called",
		[TICKET_STATUS.IN_SERVICE]: "With doctor",
		[TICKET_STATUS.DONE]: "Done",
		[TICKET_STATUS.NO_SHOW]: "No-show",
		[TICKET_STATUS.CANCELLED]: "Cancelled",
		[TICKET_STATUS.UNSERVED]: "Not served",
	},
);

export const ROOM_PHASE_LABEL = bilingual(
	{
		[ROOM_PHASE.OPEN]: "Praktik berjalan",
		[ROOM_PHASE.NOT_STARTED]: "Dokter belum mulai",
		[ROOM_PHASE.CLOSED]: "Istirahat",
	},
	{
		[ROOM_PHASE.OPEN]: "In session",
		[ROOM_PHASE.NOT_STARTED]: "Doctor not started",
		[ROOM_PHASE.CLOSED]: "On a break",
	},
);

export const FLAG_LABEL = bilingual(
	{
		[PRIORITY_FLAG.ELDERLY]: "Lansia",
		[PRIORITY_FLAG.PREGNANT]: "Ibu hamil",
		[PRIORITY_FLAG.DISABILITY]: "Disabilitas",
		[PRIORITY_FLAG.URGENT]: "Mendesak",
	},
	{
		[PRIORITY_FLAG.ELDERLY]: "Elderly",
		[PRIORITY_FLAG.PREGNANT]: "Pregnant",
		[PRIORITY_FLAG.DISABILITY]: "Disability",
		[PRIORITY_FLAG.URGENT]: "Urgent",
	},
);

export const SLOT_TYPE_LABEL = bilingual(
	{
		[SLOT_TYPE.GENERAL]: "Umum",
		[SLOT_TYPE.FOLLOW_UP]: "Kontrol",
		[SLOT_TYPE.DENTAL]: "Gigi",
		[SLOT_TYPE.CHILD]: "Anak",
	},
	{
		[SLOT_TYPE.GENERAL]: "General",
		[SLOT_TYPE.FOLLOW_UP]: "Follow-up",
		[SLOT_TYPE.DENTAL]: "Dental",
		[SLOT_TYPE.CHILD]: "Children",
	},
);

export const ORDER_BASIS_LABEL = bilingual(
	{
		[ORDER_BASIS.APPOINTMENT]: "Janji temu",
		[ORDER_BASIS.WALK_IN_SLOT]: "Datang langsung",
		[ORDER_BASIS.WALK_IN_OVERFLOW]: "Datang langsung, setelah sesi",
		[ORDER_BASIS.LATE_APPOINTMENT]: "Janji temu terlambat",
		[ORDER_BASIS.REQUEUED]: "Terlewat, masuk lagi",
		[ORDER_BASIS.TRANSFERRED]: "Pindahan ruang",
	},
	{
		[ORDER_BASIS.APPOINTMENT]: "Appointment",
		[ORDER_BASIS.WALK_IN_SLOT]: "Walk-in",
		[ORDER_BASIS.WALK_IN_OVERFLOW]: "Walk-in, after session",
		[ORDER_BASIS.LATE_APPOINTMENT]: "Late appointment",
		[ORDER_BASIS.REQUEUED]: "Missed, back in line",
		[ORDER_BASIS.TRANSFERRED]: "Transferred",
	},
);

export const APPOINTMENT_STATUS_LABEL = bilingual(
	{
		[APPOINTMENT_STATUS.BOOKED]: "Terjadwal",
		[APPOINTMENT_STATUS.CHECKED_IN]: "Sudah check-in",
		[APPOINTMENT_STATUS.COMPLETED]: "Selesai",
		[APPOINTMENT_STATUS.NO_SHOW]: "Tidak datang",
		[APPOINTMENT_STATUS.CANCELLED]: "Dibatalkan",
	},
	{
		[APPOINTMENT_STATUS.BOOKED]: "Booked",
		[APPOINTMENT_STATUS.CHECKED_IN]: "Checked in",
		[APPOINTMENT_STATUS.COMPLETED]: "Completed",
		[APPOINTMENT_STATUS.NO_SHOW]: "No-show",
		[APPOINTMENT_STATUS.CANCELLED]: "Cancelled",
	},
);

export const ROLE_LABEL = bilingual(
	{ [ROLE.ADMIN]: "Admin klinik", [ROLE.DESK]: "Meja pendaftaran", [ROLE.DOCTOR]: "Dokter" },
	{ [ROLE.ADMIN]: "Clinic admin", [ROLE.DESK]: "Front desk", [ROLE.DOCTOR]: "Doctor" },
);

export const WAIT_BASIS_LABEL = bilingual(
	{
		[WAIT_BASIS.DOCTOR]: "dari konsultasi terakhir dokter ini",
		[WAIT_BASIS.CLINIC]: "dari konsultasi terakhir di klinik ini",
		[WAIT_BASIS.SCHEDULE]: "dari lama slot di jadwal, belum ada riwayat",
	},
	{
		[WAIT_BASIS.DOCTOR]: "from this doctor's recent consultations",
		[WAIT_BASIS.CLINIC]: "from this clinic's recent consultations",
		[WAIT_BASIS.SCHEDULE]: "from the schedule's slot length, no history yet",
	},
);

export const WEEKDAY_LABEL = bilingual(
	{ 0: "Minggu", 1: "Senin", 2: "Selasa", 3: "Rabu", 4: "Kamis", 5: "Jumat", 6: "Sabtu" },
	{ 0: "Sunday", 1: "Monday", 2: "Tuesday", 3: "Wednesday", 4: "Thursday", 5: "Friday", 6: "Saturday" },
);
