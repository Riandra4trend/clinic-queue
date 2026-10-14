export type TBookingMessageParams = {
	clinicName: string;
	dateLabel: string;
	time: string;
	zone: string;
	bookingCode: string;
	link: string;
};

export type TTicketMessageParams = {
	clinicName: string;
	number: string;
	roomName: string;
	position: number | null;
	link: string;
};

export const NOTIFICATION_LOCALE = "id-ID";

export const NOTIFICATION_MESSAGE = {
	BOOKING_CONFIRMED: (params: TBookingMessageParams): string =>
		`${params.clinicName}: janji temu Anda tercatat untuk ${params.dateLabel} pukul ${params.time} ${params.zone}. Kode booking ${params.bookingCode}. Saat tiba, pindai QR di meja pendaftaran. Pantau status atau batalkan: ${params.link}`,
	REMINDER: (params: TBookingMessageParams): string =>
		`${params.clinicName}: pengingat janji temu ${params.dateLabel} pukul ${params.time} ${params.zone}, kode booking ${params.bookingCode}. Jika berhalangan, mohon batalkan agar slot bisa dipakai pasien lain: ${params.link}`,
	CHECKED_IN: (params: TTicketMessageParams): string =>
		`${params.clinicName}: nomor antrean Anda ${params.number} untuk ${params.roomName}, saat ini urutan ke-${params.position ?? 1}. Pantau antrean: ${params.link}`,
	POSITION_NEAR: (params: TTicketMessageParams): string =>
		`Antrean ${params.number}: Anda urutan ke-${params.position ?? 1}. Mohon tetap berada di dekat ${params.roomName}.`,
	CALLED: (params: TTicketMessageParams): string =>
		`Nomor antrean ${params.number}, silakan menuju ${params.roomName} sekarang.`,
	RECALLED: (params: TTicketMessageParams): string =>
		`Panggilan ulang untuk nomor antrean ${params.number}: silakan menuju ${params.roomName} sekarang.`,
	TRANSFERRED: (params: TTicketMessageParams): string =>
		`Nomor antrean ${params.number} dipindahkan ke ${params.roomName}. Pantau posisi Anda: ${params.link}`,
} as const;
