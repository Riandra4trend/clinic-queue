import { A, G } from "@mobily/ts-belt";
import { match as tsMatch } from "ts-pattern";

export type TSseMessage = {
	event: string;
	id: string | null;
	data: string;
};

export type TSseReader = {
	next: () => Promise<TSseMessage>;
	close: () => Promise<void>;
};

const FIELD = /^(event|id|data|retry): ?(.*)$/;
const SSE_FIELD = { EVENT: "event", ID: "id", DATA: "data" } as const;
const BLOCK_END = "\n\n";
const TIMEOUT_MS = 3_000;

const parseBlock = (block: string): TSseMessage =>
	A.reduce(
		block.split("\n"),
		{ event: "message", id: null, data: "" } as TSseMessage,
		(message: TSseMessage, line: string): TSseMessage => {
			const match = FIELD.exec(line);
			if (G.isNullable(match)) {
				return message;
			}
			const [, field, value = ""] = match;
			return tsMatch(field)
				.with(SSE_FIELD.EVENT, (): TSseMessage => ({ ...message, event: value }))
				.with(SSE_FIELD.ID, (): TSseMessage => ({ ...message, id: value }))
				.with(SSE_FIELD.DATA, (): TSseMessage => ({ ...message, data: message.data + value }))
				.otherwise((): TSseMessage => message);
		},
	);

export const readSse = (response: Response): TSseReader => {
	const body = response.body;
	if (G.isNullable(body)) {
		throw new Error("The response has no body to stream");
	}
	const reader = body.getReader();
	const decoder = new TextDecoder();
	let buffer = "";
	const next = async (): Promise<TSseMessage> => {
		const end = buffer.indexOf(BLOCK_END);
		if (end >= 0) {
			const block = buffer.slice(0, end);
			buffer = buffer.slice(end + BLOCK_END.length);
			return parseBlock(block);
		}
		const chunk = await Promise.race([
			reader.read(),
			new Promise<never>((_, reject): void => {
				setTimeout((): void => reject(new Error("Timed out waiting for a server-sent event")), TIMEOUT_MS);
			}),
		]);
		if (chunk.done) {
			throw new Error("The stream ended");
		}
		buffer += decoder.decode(chunk.value, { stream: true });
		return next();
	};
	return { next, close: (): Promise<void> => reader.cancel() };
};
