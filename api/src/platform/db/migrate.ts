import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { A, G } from "@mobily/ts-belt";
import { LOG_EVENT } from "../../shared/log-events.ts";
import type { TLogger } from "../logger.ts";
import type { TDb } from "./database.ts";

const MIGRATION_FILE = /^(\d{4})_[a-z0-9_]+\.sql$/;
const FIRST_MIGRATION = "0001_init.sql";
const CANDIDATE_DIRS: readonly string[] = ["../migrations", "../../migrations", "../../../migrations"];

type TVersionRow = { version: number };

export type TMigration = {
	version: number;
	name: string;
	sql: string;
};

export const findMigrationsDir = (from: string = import.meta.dirname): string => {
	const found = A.find(CANDIDATE_DIRS, (candidate: string): boolean =>
		existsSync(join(resolve(from, candidate), FIRST_MIGRATION)),
	);
	return resolve(from, found ?? CANDIDATE_DIRS[0] ?? "");
};

export const loadMigrations = (directory: string = findMigrationsDir()): readonly TMigration[] =>
	A.sort(
		A.filterMap(readdirSync(directory), (file: string): TMigration | undefined => {
			const version = MIGRATION_FILE.exec(file)?.[1];
			return G.isNullable(version)
				? undefined
				: { version: Number(version), name: file, sql: readFileSync(join(directory, file), "utf8") };
		}),
		(left: TMigration, right: TMigration): number => left.version - right.version,
	);

const ensureLedger = (db: TDb): void =>
	db.exec(
		"CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)",
	);

export const appliedVersions = (db: TDb): readonly number[] =>
	A.map(
		db.all<TVersionRow>("SELECT version FROM schema_migrations ORDER BY version"),
		(row: TVersionRow): number => row.version,
	);

export const migrate = (
	db: TDb,
	logger: TLogger,
	migrations: readonly TMigration[] = loadMigrations(),
): number => {
	ensureLedger(db);
	const applied = appliedVersions(db);
	const pending = A.reject(migrations, (migration: TMigration): boolean =>
		A.includes(applied, migration.version),
	);
	A.forEach(pending, (migration: TMigration): void => {
		db.transaction((): void => {
			db.exec(migration.sql);
			db.run(
				"INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)",
				migration.version,
				migration.name,
				new Date().toISOString(),
			);
		});
		logger.info(LOG_EVENT.MIGRATION_APPLIED, { version: migration.version, migration: migration.name });
	});
	return A.length(pending);
};
