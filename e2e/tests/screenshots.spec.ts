import path from "node:path";
import { type Page, test } from "@playwright/test";
import {
	clinicId,
	DESKTOP,
	MOBILE,
	PATH,
	queueOf,
	roomNamed,
	settle,
	signIn,
	statusToken,
	TERATAI,
} from "./support.ts";

const DOCS = path.join(import.meta.dirname, "..", "..", "docs", "screenshots");
const CALL_ROOM = "Ruang 1";

const shoot = async (page: Page, name: string): Promise<void> => {
	await settle(page);
	await page.waitForTimeout(800);
	await page.screenshot({ path: path.join(DOCS, `${name}.png`) });
};

test("capture the product screens", async ({ browser }): Promise<void> => {
	const tv = await browser.newPage({ viewport: DESKTOP });
	await tv.goto(`/tv/${TERATAI}`);
	await tv.getByRole("button", { name: "Mulai" }).click();
	const doctor = await browser.newPage({ viewport: DESKTOP });
	await signIn(doctor.request, "rina");
	const id = await clinicId(doctor.request);
	const room = roomNamed(await queueOf(doctor.request, id), CALL_ROOM);
	await doctor.request.post(PATH.roomAction(id, room.roomId, "complete-and-call-next"));
	await tv.waitForTimeout(1200);
	await shoot(tv, "01-tv-queue-display");

	const desk = await browser.newPage({ viewport: DESKTOP });
	await signIn(desk.request, "meja");
	await desk.goto("/staff/meja");
	await shoot(desk, "02-front-desk-console");

	const consultant = await browser.newPage({ viewport: DESKTOP });
	await signIn(consultant.request, "bagus");
	await consultant.goto("/staff/dokter");
	await shoot(consultant, "03-doctor-console");

	const waiting = roomNamed(await queueOf(desk.request, id), CALL_ROOM).waiting;
	const third = waiting[Math.min(2, waiting.length - 1)];
	if (third !== undefined) {
		const phone = await browser.newPage({ viewport: MOBILE, deviceScaleFactor: 1 });
		await phone.goto(`/s/${await statusToken(desk.request, id, third.ticketId)}`);
		await shoot(phone, "04-patient-live-status");
	}

	const admin = await browser.newPage({ viewport: DESKTOP });
	await signIn(admin.request, "admin");
	await admin.goto("/staff/wawasan");
	await shoot(admin, "05-no-show-insights");
});
