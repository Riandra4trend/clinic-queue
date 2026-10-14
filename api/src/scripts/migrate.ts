import { readConfig } from "../platform/config.ts";
import { openDatabase } from "../platform/db/database.ts";
import { migrate } from "../platform/db/migrate.ts";
import { createLogger } from "../platform/logger.ts";

const config = readConfig(process.env);
const logger = createLogger({ environment: config.environment, minLevel: config.logLevel });
const db = openDatabase(config.databasePath);
migrate(db, logger);
db.close();
