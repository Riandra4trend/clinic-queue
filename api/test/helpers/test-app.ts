import { API_PATH } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { Hono } from "hono";
import { createApp } from "../../src/app.ts";
import { createAppContext, type TAppContext } from "../../src/app-context.ts";
import {
	DELIVERY_STATUS,
	type TDeliveryReceipt,
	type TNotifier,
	type TOutboundMessage,
} from "../../src/notify/notifier.ts";
import { manualClock, type TManualClock } from "../../src/platform/clock.ts";
import { readConfig } from "../../src/platform/config.ts";
import { IN_MEMORY, openDatabase } from "../../src/platform/db/database.ts";
import { migrate } from "../../src/platform/db/migrate.ts";
import type { THonoEnv } from "../../src/platform/http/hono-env.ts";
import { randomId } from "../../src/platform/ids.ts";
import { silentLogger } from "../../src/platform/logger.ts";
import { seedClinic, type TSeededClinic } from "../../src/seed/seed-catalog.ts";
import { SEED_CLINICS, type TSeedClinic } from "../../src/seed/seed-data.ts";

export const TEST_PIN = "135790";
export const TEST_NOW = Date.parse("2026-10-14T07:30:00+07:00");
const SECRET = "test-secret-that-is-long-enough-for-hmac-signing-0001";
const SESSION_COOKIE = /cq_session=([^;]+)/;

export type TTestApp = {
	app: Hono<THonoEnv>;
	context: TAppContext;
	clock: TManualClock;
	sent: TOutboundMessage[];
	teratai: TSeededClinic;
	cempaka: TSeededClinic;
	login: (clinicSlug: string, username: string) => Promise<string>;
	call: (method: string, path: string, token: string | null, body?: unknown) => Promise<Response>;
};

const recordingNotifier = (sent: TOutboundMessage[]): TNotifier => ({
	name: "recording",
	send: async (message: TOutboundMessage): Promise<TDeliveryReceipt> => {
		sent.push(message);
		return { status: DELIVERY_STATUS.SENT, providerMessageId: message.messageId };
	},
});

export const createTestApp = (): TTestApp => {
	const clock = manualClock(TEST_NOW);
	const db = openDatabase(IN_MEMORY);
	migrate(db, silentLogger());
	const sent: TOutboundMessage[] = [];
	const config = readConfig({ APP_ENV: "test", APP_SECRET: SECRET, DEMO_MODE: "true", DEMO_PIN: TEST_PIN });
	const context = createAppContext({
		config,
		db,
		clock: clock.now,
		logger: silentLogger(),
		ids: randomId,
		notifier: recordingNotifier(sent),
	});
	const seeded = A.map(
		SEED_CLINICS,
		(spec: TSeedClinic): TSeededClinic => seedClinic(context, spec, TEST_PIN),
	);
	const app = createApp(context);
	const call = (method: string, path: string, token: string | null, body?: unknown): Promise<Response> =>
		Promise.resolve(
			app.request(path, {
				method,
				headers: {
					"content-type": "application/json",
					...(G.isNullable(token) ? {} : { authorization: `Bearer ${token}` }),
				},
				...(body === undefined ? {} : { body: JSON.stringify(body) }),
			}),
		);
	const login = async (clinicSlug: string, username: string): Promise<string> => {
		const response = await call("POST", API_PATH.LOGIN, null, { clinicSlug, username, pin: TEST_PIN });
		const cookie = SESSION_COOKIE.exec(response.headers.get("set-cookie") ?? "")?.[1];
		if (G.isNullable(cookie)) {
			throw new Error(`login failed with ${response.status}`);
		}
		return cookie;
	};
	return {
		app,
		context,
		clock,
		sent,
		teratai: seeded[0] as TSeededClinic,
		cempaka: seeded[1] as TSeededClinic,
		login,
		call,
	};
};

export const json = async <T>(response: Response): Promise<T> => (await response.json()) as T;
