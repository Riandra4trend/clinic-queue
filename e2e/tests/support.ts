import { type APIRequestContext, expect, type Page } from "@playwright/test";

export const DEMO_PIN = "246810";
export const TERATAI = "teratai-demo";
export const MOBILE = { width: 390, height: 844 } as const;
export const DESKTOP = { width: 1440, height: 900 } as const;

export const PATH = {
	login: "/api/auth/login",
	clinics: "/api/public/clinics",
	queue: (clinicId: string): string => `/api/clinics/${clinicId}/queue`,
	roomAction: (clinicId: string, roomId: string, action: string): string =>
		`/api/clinics/${clinicId}/rooms/${roomId}/${action}`,
	statusLink: (clinicId: string, ticketId: string): string =>
		`/api/clinics/${clinicId}/tickets/${ticketId}/status-link`,
	walkIns: (clinicId: string): string => `/api/clinics/${clinicId}/walk-ins`,
} as const;

export type TRoom = {
	roomId: string;
	roomName: string;
	phase: string;
	active: { ticketId: string; number: string } | null;
	waiting: readonly { ticketId: string; number: string; patientName: string; position: number }[];
};

export type TQueue = {
	rooms: readonly TRoom[];
};

export const signIn = async (request: APIRequestContext, username: string): Promise<void> => {
	const response = await request.post(PATH.login, { data: { clinicSlug: TERATAI, username, pin: DEMO_PIN } });
	expect(response.ok()).toBeTruthy();
};

export const clinicId = async (request: APIRequestContext): Promise<string> => {
	const clinics = (await (await request.get(PATH.clinics)).json()) as readonly { id: string; slug: string }[];
	const clinic = clinics.find((candidate): boolean => candidate.slug === TERATAI);
	if (clinic === undefined) {
		throw new Error("The seeded demo clinic is missing");
	}
	return clinic.id;
};

export const queueOf = async (request: APIRequestContext, id: string): Promise<TQueue> =>
	(await (await request.get(PATH.queue(id))).json()) as TQueue;

export const roomNamed = (queue: TQueue, name: string): TRoom => {
	const room = queue.rooms.find((candidate): boolean => candidate.roomName === name);
	if (room === undefined) {
		throw new Error(`Room ${name} is missing`);
	}
	return room;
};

export const statusToken = async (
	request: APIRequestContext,
	id: string,
	ticketId: string,
): Promise<string> =>
	((await (await request.get(PATH.statusLink(id, ticketId))).json()) as { statusToken: string }).statusToken;

export const settle = async (page: Page): Promise<void> => {
	await page.waitForLoadState("networkidle").catch((): void => undefined);
	await page.evaluate(async (): Promise<void> => {
		await document.fonts.ready;
	});
};
