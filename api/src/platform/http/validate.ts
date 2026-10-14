import { ERROR_CODE, type TValidationIssue } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { z } from "zod";
import { appError } from "../errors.ts";
import type { THonoContext } from "./hono-env.ts";

const ROOT_LOCATION = "body";
const PATH_SEPARATOR = ".";

const toIssues = (error: z.ZodError): readonly TValidationIssue[] =>
	A.map(
		error.issues,
		(issue): TValidationIssue => ({
			loc: A.isEmpty(issue.path) ? ROOT_LOCATION : A.join(A.map(issue.path, String), PATH_SEPARATOR),
			msg: issue.message,
		}),
	);

export const parseWith = <TOutput>(schema: z.ZodType<TOutput>, value: unknown): TOutput => {
	const parsed = schema.safeParse(value);
	if (!parsed.success) {
		throw appError(ERROR_CODE.VALIDATION_ERROR, toIssues(parsed.error));
	}
	return parsed.data;
};

export const readJson = async <TOutput>(c: THonoContext, schema: z.ZodType<TOutput>): Promise<TOutput> => {
	const body: unknown = await c.req.json().catch((): null => null);
	return parseWith(schema, body);
};
