import { A, G } from "@mobily/ts-belt";

const TEXT_UTILITY = "text-";
const BACKGROUND_UTILITY = "bg-";
const NOT_PAINTED_AS_TEXT = "svg, .sr-only";

export const BUILT_IN_COLOURS: Readonly<Record<string, string>> = { white: "#ffffff" };

export type TRenderedText = {
	content: string;
	text: string | null;
	background: string | null;
};

const colourOn = (
	element: Element,
	utility: string,
	palette: Readonly<Record<string, string>>,
): string | null =>
	A.find(
		A.map(Array.from(element.classList), (name: string): string =>
			name.startsWith(utility) ? name.slice(utility.length) : "",
		),
		(name: string): boolean => G.isNotNullable(palette[name]),
	) ?? null;

const nearestColour = (
	element: Element | null,
	utility: string,
	palette: Readonly<Record<string, string>>,
): string | null =>
	G.isNullable(element)
		? null
		: (colourOn(element, utility, palette) ?? nearestColour(element.parentElement, utility, palette));

const textNodesOf = (node: Node): readonly Text[] =>
	A.flat(
		A.map(Array.from(node.childNodes), (child: ChildNode): readonly Text[] =>
			child instanceof Text ? [child] : textNodesOf(child),
		),
	);

export const renderedTextColours = (
	root: Element,
	palette: Readonly<Record<string, string>>,
): readonly TRenderedText[] =>
	A.filterMap(textNodesOf(root), (node: Text): TRenderedText | undefined => {
		const parent = node.parentElement;
		const content = (node.textContent ?? "").trim();
		return G.isNullable(parent) ||
			content.length === 0 ||
			G.isNotNullable(parent.closest(NOT_PAINTED_AS_TEXT))
			? undefined
			: {
					content,
					text: nearestColour(parent, TEXT_UTILITY, palette),
					background: nearestColour(parent, BACKGROUND_UTILITY, palette),
				};
	});
