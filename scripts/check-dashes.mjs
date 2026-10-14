import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const forbidden = new RegExp(`[${String.fromCharCode(0x2013, 0x2014)}]`);
const textFile =
	/\.(ts|tsx|mjs|js|json|md|css|html|sql|svg|yml|yaml|txt|example|webmanifest)$|(^|\/)(Makefile|Dockerfile|AGENTS\.md|CLAUDE\.md|\.gitignore|\.gitattributes|\.npmrc|\.dockerignore|\.editorconfig)$/;

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
	encoding: "utf8",
})
	.split("\n")
	.filter((file) => file.length > 0 && textFile.test(file) && file !== "package-lock.json");

const offenders = files.flatMap((file) =>
	readFileSync(file, "utf8")
		.split("\n")
		.flatMap((line, index) => (forbidden.test(line) ? [`${file}:${index + 1}`] : [])),
);

if (offenders.length > 0) {
	console.error(`Em or en dash found (rewrite with ordinary punctuation):\n${offenders.join("\n")}`);
	process.exit(1);
}
console.log(`No em or en dashes in ${files.length} files.`);
