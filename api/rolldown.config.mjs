import { defineConfig } from "rolldown";

export default defineConfig({
	input: {
		server: "src/main.ts",
		seed: "src/scripts/seed.ts",
	},
	platform: "node",
	external: [/^node:/],
	output: {
		dir: "dist",
		format: "esm",
		entryFileNames: "[name].mjs",
		chunkFileNames: "chunks/[name]-[hash].mjs",
		sourcemap: true,
		cleanDir: true,
	},
});
