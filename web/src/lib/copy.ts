export const LOCALE = {
	ID: "id",
	EN: "en",
} as const;
export type TLocale = (typeof LOCALE)[keyof typeof LOCALE];

type TCopyValue = string | ((...args: never[]) => string);
export type TCopyShape = Readonly<Record<string, TCopyValue>>;
export type TSameShape<T extends TCopyShape> = {
	readonly [K in keyof T]: T[K] extends string ? string : T[K];
};
export type TBilingual<T extends TCopyShape> = { readonly id: TSameShape<T>; readonly en: TSameShape<T> };

export const bilingual = <T extends TCopyShape>(id: T, en: TSameShape<T>): TBilingual<T> => ({
	id: id as unknown as TSameShape<T>,
	en,
});

export const INTL_LOCALE: Readonly<Record<TLocale, string>> = {
	[LOCALE.ID]: "id-ID",
	[LOCALE.EN]: "en-GB",
};
