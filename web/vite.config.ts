import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import rootPackage from "../package.json" with { type: "json" };

const API_TARGET = process.env.API_TARGET ?? "http://127.0.0.1:8080";

export default defineConfig({
	plugins: [react(), tailwindcss()],
	define: {
		__APP_VERSION__: JSON.stringify(rootPackage.version),
	},
	server: {
		proxy: {
			"/api": { target: API_TARGET, changeOrigin: false },
			"/health": { target: API_TARGET, changeOrigin: false },
		},
	},
	build: {
		outDir: "dist",
		sourcemap: true,
		chunkSizeWarningLimit: 700,
	},
	test: {
		environment: "jsdom",
		include: ["src/**/*.test.{ts,tsx}"],
		maxWorkers: 2,
	},
});
