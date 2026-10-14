import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import ts from "typescript";

const sourceFile = /\.(ts|tsx)$/;

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
	encoding: "utf8",
})
	.split("\n")
	.filter((file) => sourceFile.test(file) && !file.endsWith(".d.ts"));

const isFunction = (node) =>
	ts.isArrowFunction(node) ||
	ts.isFunctionExpression(node) ||
	ts.isFunctionDeclaration(node) ||
	ts.isMethodDeclaration(node);

const missingIn = (file) => {
	const text = readFileSync(file, "utf8");
	const kind = file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
	const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
	const found = [];
	const visit = (node) => {
		if (isFunction(node) && node.type === undefined) {
			const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
			found.push(`${file}:${line + 1}`);
		}
		ts.forEachChild(node, visit);
	};
	visit(source);
	return found;
};

const offenders = files.flatMap(missingIn);

if (offenders.length > 0) {
	console.error(`Function without an explicit return type:\n${offenders.join("\n")}`);
	process.exit(1);
}
console.log(`Every function declares its return type in ${files.length} TypeScript files.`);
