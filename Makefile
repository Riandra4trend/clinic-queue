# Every target delegates to an npm script of the same purpose, so machines without make run the
# npm script directly (for example, "make ci" is "npm run ci").

.PHONY: help setup dev-api dev-web start migrate seed reset lint format typecheck test test-api test-web test-e2e screenshots bench build compose-config ci

help:
	@echo "setup           install dependencies and create a seeded local database (npm run setup)"
	@echo "dev-api         run the API with tsx watch on :8080 (npm run dev:api)"
	@echo "dev-web         run Vite on :5173, proxying /api to :8080 (npm run dev:web)"
	@echo "start           run the bundled API, serving web/dist when WEB_DIST_DIR is set (npm start)"
	@echo "migrate         apply SQLite migrations (npm run db:migrate)"
	@echo "seed            load the synthetic clinics into an empty database (npm run db:seed)"
	@echo "reset           delete the local database, migrate and seed again (npm run db:reset)"
	@echo "lint            Biome, the em and en dash check and the return type check (npm run lint)"
	@echo "format          Biome formatter (npm run format)"
	@echo "typecheck       tsc for every workspace (npm run typecheck)"
	@echo "test            API and web unit and integration tests (npm test)"
	@echo "test-e2e        Playwright journeys against the production build (npm run test:e2e)"
	@echo "screenshots     recapture docs/screenshots (npm run screenshots)"
	@echo "bench           time the 1,000-run wait simulation for lines of 5, 10 and 20 (npm run bench)"
	@echo "build          production build of the web app and the API bundle (npm run build)"
	@echo "compose-config  validate docker-compose.yml without starting containers (npm run compose:config)"
	@echo "ci              lint, typecheck, test and build (npm run ci)"

setup:
	npm run setup
dev-api:
	npm run dev:api
dev-web:
	npm run dev:web
start:
	npm start
migrate:
	npm run db:migrate
seed:
	npm run db:seed
reset:
	npm run db:reset
lint:
	npm run lint
format:
	npm run format
typecheck:
	npm run typecheck
test:
	npm test
test-api:
	npm run test:api
test-web:
	npm run test:web
test-e2e:
	npm run test:e2e
screenshots:
	npm run screenshots
bench:
	npm run bench
build:
	npm run build
compose-config:
	npm run compose:config
ci:
	npm run ci
