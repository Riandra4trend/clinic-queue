import { logger, WEB_LOG_EVENT } from "./logger.ts";

const SERVICE_WORKER_URL = "/sw.js";

export const registerServiceWorker = (): void => {
	if (!import.meta.env.PROD || !("serviceWorker" in navigator)) {
		return;
	}
	window.addEventListener("load", (): void => {
		navigator.serviceWorker.register(SERVICE_WORKER_URL).catch((error: unknown): void => {
			logger.warn(WEB_LOG_EVENT.SERVICE_WORKER_FAILED, { error: String(error) });
		});
	});
};
