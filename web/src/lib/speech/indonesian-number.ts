import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";

const UNITS: readonly string[] = [
	"nol",
	"satu",
	"dua",
	"tiga",
	"empat",
	"lima",
	"enam",
	"tujuh",
	"delapan",
	"sembilan",
	"sepuluh",
	"sebelas",
];

const WORD = {
	TEEN: "belas",
	TEN: "puluh",
	HUNDRED: "ratus",
	ONE_HUNDRED: "seratus",
	THOUSAND: "ribu",
	ONE_THOUSAND: "seribu",
} as const;

const SEPARATOR = " ";

const unit = (value: number): string => UNITS[value] ?? "";

const join = (parts: readonly string[]): string =>
	A.join(
		A.filter(parts, (part: string): boolean => part.length > 0),
		SEPARATOR,
	);

const belowHundred = (value: number): string =>
	match(value)
		.when(
			(n: number): boolean => n < 12,
			(n: number): string => unit(n),
		)
		.when(
			(n: number): boolean => n < 20,
			(n: number): string => join([unit(n % 10), WORD.TEEN]),
		)
		.otherwise((n: number): string =>
			join([unit(Math.floor(n / 10)), WORD.TEN, n % 10 === 0 ? "" : unit(n % 10)]),
		);

const belowThousand = (value: number): string => {
	const hundreds = Math.floor(value / 100);
	const rest = value % 100;
	const head = match(hundreds)
		.with(0, (): string => "")
		.with(1, (): string => WORD.ONE_HUNDRED)
		.otherwise((n: number): string => join([unit(n), WORD.HUNDRED]));
	return join([head, rest === 0 && hundreds > 0 ? "" : belowHundred(rest)]);
};

export const toIndonesianWords = (value: number): string => {
	const whole = Math.max(0, Math.floor(value));
	if (whole < 1000) {
		return belowThousand(whole);
	}
	const thousands = Math.floor(whole / 1000);
	const rest = whole % 1000;
	const head = thousands === 1 ? WORD.ONE_THOUSAND : join([belowThousand(thousands), WORD.THOUSAND]);
	return join([head, rest === 0 ? "" : belowThousand(rest)]);
};
