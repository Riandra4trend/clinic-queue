import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SCHEME = "scrypt";
const SALT_BYTES = 16;
const KEY_BYTES = 32;
const COST = 16_384;
const SEPARATOR = "$";

export const hashPin = (pin: string): string => {
	const salt = randomBytes(SALT_BYTES);
	const key = scryptSync(pin, salt, KEY_BYTES, { N: COST });
	return [SCHEME, salt.toString("base64url"), key.toString("base64url")].join(SEPARATOR);
};

export const verifyPin = (pin: string, stored: string): boolean => {
	const [scheme, salt, key] = stored.split(SEPARATOR);
	if (scheme !== SCHEME || salt === undefined || key === undefined) {
		return false;
	}
	const expected = Buffer.from(key, "base64url");
	const actual = scryptSync(pin, Buffer.from(salt, "base64url"), expected.length, { N: COST });
	return actual.length === expected.length && timingSafeEqual(actual, expected);
};
