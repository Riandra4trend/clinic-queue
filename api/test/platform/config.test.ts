import { readFileSync } from "node:fs";
import path from "node:path";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { EConfigError, readConfig } from "../../src/platform/config.ts";
import { APP_ENV, ENV_KEY } from "../../src/shared/log-events.ts";

const STRONG_SECRET = "a".repeat(48);

const exampleSecret = (): string => {
	const example = readFileSync(path.resolve(import.meta.dirname, "..", "..", "..", ".env.example"), "utf8");
	const line = A.find(example.split("\n"), (candidate: string): boolean =>
		candidate.startsWith(`${ENV_KEY.APP_SECRET}=`),
	);
	return (line ?? "").slice(ENV_KEY.APP_SECRET.length + 1).trim();
};

describe("configuration", (): void => {
	it("refuses to start in production without a long secret", (): void => {
		expect((): unknown => readConfig({ [ENV_KEY.APP_ENV]: APP_ENV.PRODUCTION })).toThrow(EConfigError);
		expect((): unknown =>
			readConfig({ [ENV_KEY.APP_ENV]: APP_ENV.PRODUCTION, [ENV_KEY.APP_SECRET]: "short" }),
		).toThrow(EConfigError);
	});

	it("refuses the .env.example placeholder secret in production", (): void => {
		const placeholder = exampleSecret();
		expect(placeholder.length).toBeGreaterThan(0);
		expect((): unknown =>
			readConfig({ [ENV_KEY.APP_ENV]: APP_ENV.PRODUCTION, [ENV_KEY.APP_SECRET]: placeholder }),
		).toThrow(EConfigError);
		expect(
			readConfig({ [ENV_KEY.APP_ENV]: APP_ENV.PRODUCTION, [ENV_KEY.APP_SECRET]: STRONG_SECRET }).secret,
		).toBe(STRONG_SECRET);
	});

	it("treats empty values as unset and makes a throwaway secret outside production", (): void => {
		const config = readConfig({ [ENV_KEY.APP_SECRET]: "", [ENV_KEY.CLOCK_START]: "", [ENV_KEY.PORT]: "" });
		expect(config.secretIsEphemeral).toBe(true);
		expect(config.secret.length).toBeGreaterThanOrEqual(32);
		expect(config.clockStart).toBeNull();
		expect(config.port).toBe(8080);
	});

	it("secures cookies and turns the demo off by default in production", (): void => {
		const config = readConfig({ [ENV_KEY.APP_ENV]: APP_ENV.PRODUCTION, [ENV_KEY.APP_SECRET]: STRONG_SECRET });
		expect(config.cookieSecure).toBe(true);
		expect(config.demoMode).toBe(false);
	});
});
