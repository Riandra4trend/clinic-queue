import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync, type SQLInputValue, type StatementSync } from "node:sqlite";

export const IN_MEMORY = ":memory:";

export type TSqlValue = SQLInputValue;
export type TRunResult = { changes: number };

export type TDb = {
	all: <TRow>(sql: string, ...params: readonly TSqlValue[]) => readonly TRow[];
	get: <TRow>(sql: string, ...params: readonly TSqlValue[]) => TRow | undefined;
	run: (sql: string, ...params: readonly TSqlValue[]) => TRunResult;
	exec: (sql: string) => void;
	transaction: <TResult>(work: () => TResult) => TResult;
	close: () => void;
};

const PRAGMAS = [
	"PRAGMA foreign_keys = ON",
	"PRAGMA busy_timeout = 5000",
	"PRAGMA synchronous = NORMAL",
] as const;
const WAL = "PRAGMA journal_mode = WAL";

export const openDatabase = (path: string): TDb => {
	if (path !== IN_MEMORY) {
		mkdirSync(dirname(path), { recursive: true });
	}
	const raw = new DatabaseSync(path);
	raw.exec(path === IN_MEMORY ? PRAGMAS.join(";") : [WAL, ...PRAGMAS].join(";"));
	const statements = new Map<string, StatementSync>();
	const prepare = (sql: string): StatementSync => {
		const cached = statements.get(sql);
		if (cached !== undefined) {
			return cached;
		}
		const statement = raw.prepare(sql);
		statements.set(sql, statement);
		return statement;
	};
	let depth = 0;
	const transaction = <TResult>(work: () => TResult): TResult => {
		const savepoint = `sp_${depth}`;
		raw.exec(`SAVEPOINT ${savepoint}`);
		depth += 1;
		try {
			const result = work();
			depth -= 1;
			raw.exec(`RELEASE ${savepoint}`);
			return result;
		} catch (error) {
			depth -= 1;
			raw.exec(`ROLLBACK TO ${savepoint}`);
			raw.exec(`RELEASE ${savepoint}`);
			throw error;
		}
	};
	return {
		all: <TRow>(sql: string, ...params: readonly TSqlValue[]): readonly TRow[] =>
			prepare(sql).all(...params) as unknown as readonly TRow[],
		get: <TRow>(sql: string, ...params: readonly TSqlValue[]): TRow | undefined =>
			prepare(sql).get(...params) as unknown as TRow | undefined,
		run: (sql: string, ...params: readonly TSqlValue[]): TRunResult => ({
			changes: Number(prepare(sql).run(...params).changes),
		}),
		exec: (sql: string): void => raw.exec(sql),
		transaction,
		close: (): void => raw.close(),
	};
};
