import { expect, test } from "@playwright/test";
import {
	clinicId,
	DESKTOP,
	MOBILE,
	PATH,
	queueOf,
	roomNamed,
	signIn,
	statusToken,
	TERATAI,
} from "./support.ts";

const PROCEDURE_ROOM = "Ruang Tindakan";
const PATIENT_NAME = "Uji Contohwati Pasien";

test("a patient books online and sees the booking on the status page", async ({ page }): Promise<void> => {
	await page.setViewportSize(MOBILE);
	await page.goto(`/klinik/${TERATAI}`);
	await page.getByRole("button", { name: /dr\. Rina Kusumawardani/ }).click();
	const days = page.locator("button[data-day]");
	const free = page.locator("button[data-slot]:not([disabled])");
	for (let index = 0; index < 7 && (await free.count()) === 0; index += 1) {
		await days.nth(index).click();
		await page.waitForTimeout(400);
	}
	await free.first().click();
	await page.getByLabel("Nama lengkap").fill("Laras Contoh Pertiwi");
	await page.getByLabel("Nomor ponsel (WhatsApp)").fill("0812 0000 4455");
	await page.getByLabel("Tahun lahir").fill("1987");
	await page.getByRole("button", { name: "Konfirmasi janji temu" }).click();
	await expect(page.getByText("Janji temu tercatat")).toBeVisible();
	const code = (await page.locator(".ticket-glyphs").first().textContent())?.trim() ?? "";
	expect(code).toMatch(/^TRT-\d{4}$/);
	await page.getByRole("link", { name: "Buka halaman status" }).click();
	await expect(page.getByText(code)).toBeVisible();
	await expect(page.getByRole("button", { name: "Batalkan janji temu" })).toBeVisible();
});

test("a walk-in is called and both the patient's phone and the TV update live", async ({
	browser,
}): Promise<void> => {
	const desk = await browser.newPage({ viewport: DESKTOP });
	await signIn(desk.request, "meja");
	const id = await clinicId(desk.request);
	const procedure = roomNamed(await queueOf(desk.request, id), PROCEDURE_ROOM);
	const created = await desk.request.post(PATH.walkIns(id), {
		data: {
			roomId: procedure.roomId,
			fullName: PATIENT_NAME,
			phone: null,
			birthYear: 1950,
			whatsappConsent: false,
			priority: null,
		},
	});
	expect(created.ok()).toBeTruthy();
	const ticket = (await created.json()) as { ticketId: string; ticketNumber: string };

	const phone = await browser.newPage({ viewport: MOBILE });
	await phone.goto(`/s/${await statusToken(desk.request, id, ticket.ticketId)}`);
	await expect(phone.getByText(ticket.ticketNumber)).toBeVisible();
	await expect(phone.getByText("Urutan Anda")).toBeVisible();

	const tv = await browser.newPage({ viewport: DESKTOP });
	await tv.goto(`/tv/${TERATAI}`);
	await tv.getByRole("button", { name: "Mulai" }).click();

	await desk.goto("/staff/dokter");
	await desk.getByLabel("Ruang", { exact: true }).selectOption({ label: PROCEDURE_ROOM });
	await desk.getByRole("button", { name: "Panggil berikutnya" }).click();

	await expect(phone.getByText("Giliran Anda")).toBeVisible();
	await expect(phone.getByText("Silakan masuk ke Ruang Tindakan sekarang.")).toBeVisible();
	await expect(tv.locator("[aria-live='assertive']").getByText(ticket.ticketNumber)).toBeVisible();
	await expect(tv.getByText(PATIENT_NAME)).toHaveCount(0);
	await expect(tv.getByText("U. C.").first()).toBeVisible();
});

test("the desk console lists today's rooms and the rotating check-in code", async ({
	page,
}): Promise<void> => {
	await page.setViewportSize(DESKTOP);
	await signIn(page.request, "meja");
	await page.goto("/staff/meja");
	await expect(page.getByRole("heading", { name: "Meja pendaftaran" })).toBeVisible();
	await expect(page.getByText("Check-in mandiri")).toBeVisible();
	await expect(page.getByText(/Berganti dalam \d+ detik/)).toBeVisible();
	await expect(page.getByRole("heading", { name: /Ruang 1/ })).toBeVisible();
});
