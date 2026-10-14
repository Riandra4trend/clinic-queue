import { readFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const icons = path.join(import.meta.dirname, "..", "web", "public", "icons");
const targets = [
	{ source: "icon.svg", output: "icon-192.png", size: 192 },
	{ source: "icon.svg", output: "icon-512.png", size: 512 },
	{ source: "maskable.svg", output: "maskable-512.png", size: 512 },
];

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
	for (const target of targets) {
		const page = await browser.newPage({ viewport: { width: target.size, height: target.size } });
		const svg = readFileSync(path.join(icons, target.source), "utf8");
		await page.setContent(
			`<html><body style="margin:0">${svg.replace("<svg ", `<svg width="${target.size}" height="${target.size}" `)}</body></html>`,
		);
		await page.screenshot({ path: path.join(icons, target.output), omitBackground: true });
		await page.close();
		console.log(`rendered ${target.output}`);
	}
} finally {
	await browser.close();
}
