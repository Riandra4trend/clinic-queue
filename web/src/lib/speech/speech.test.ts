import { describe, expect, it } from "vitest";
import { announcementText, spokenRoom, spokenTicket } from "./announcement.ts";
import { toIndonesianWords } from "./indonesian-number.ts";

describe("Indonesian number words", (): void => {
	it("handles the irregular forms", (): void => {
		expect(toIndonesianWords(0)).toBe("nol");
		expect(toIndonesianWords(10)).toBe("sepuluh");
		expect(toIndonesianWords(11)).toBe("sebelas");
		expect(toIndonesianWords(12)).toBe("dua belas");
		expect(toIndonesianWords(19)).toBe("sembilan belas");
		expect(toIndonesianWords(20)).toBe("dua puluh");
		expect(toIndonesianWords(47)).toBe("empat puluh tujuh");
		expect(toIndonesianWords(100)).toBe("seratus");
		expect(toIndonesianWords(101)).toBe("seratus satu");
		expect(toIndonesianWords(111)).toBe("seratus sebelas");
		expect(toIndonesianWords(250)).toBe("dua ratus lima puluh");
		expect(toIndonesianWords(1000)).toBe("seribu");
		expect(toIndonesianWords(2024)).toBe("dua ribu dua puluh empat");
	});
});

describe("spoken call", (): void => {
	it("reads the ticket letter, then the number without leading zeros", (): void => {
		expect(spokenTicket("A-012")).toBe("A, dua belas");
		expect(spokenTicket("B-100")).toBe("B, seratus");
	});

	it("reads room numbers as words", (): void => {
		expect(spokenRoom("Ruang 2")).toBe("Ruang dua");
		expect(spokenRoom("Ruang Tindakan")).toBe("Ruang Tindakan");
	});

	it("builds the full Indonesian announcement, with a recall variant", (): void => {
		expect(announcementText("A-012", "Ruang 2", false)).toBe(
			"Nomor antrean, A, dua belas. Silakan ke Ruang dua.",
		);
		expect(announcementText("C-005", "Ruang 3", true)).toBe(
			"Panggilan ulang, nomor antrean, C, lima. Silakan ke Ruang tiga.",
		);
	});
});
