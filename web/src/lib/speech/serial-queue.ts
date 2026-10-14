export type TSerialQueue<TItem> = {
	push: (item: TItem) => void;
	idle: () => Promise<void>;
};

export const createSerialQueue = <TItem>(
	run: (item: TItem) => Promise<void>,
	onError: (error: unknown) => void,
): TSerialQueue<TItem> => {
	let tail: Promise<void> = Promise.resolve();
	return {
		push: (item: TItem): void => {
			tail = tail.then((): Promise<void> => run(item)).catch(onError);
		},
		idle: (): Promise<void> => tail,
	};
};
