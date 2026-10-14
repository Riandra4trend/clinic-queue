import type { ButtonHTMLAttributes, FC, ReactElement } from "react";
import { match } from "ts-pattern";

export const BUTTON_TONE = {
	PRIMARY: "primary",
	STRONG: "strong",
	SECONDARY: "secondary",
	GHOST: "ghost",
	DANGER: "danger",
} as const;
export type TButtonTone = (typeof BUTTON_TONE)[keyof typeof BUTTON_TONE];

export const BUTTON_SIZE = {
	SM: "sm",
	MD: "md",
	LG: "lg",
	XL: "xl",
} as const;
export type TButtonSize = (typeof BUTTON_SIZE)[keyof typeof BUTTON_SIZE];

type TButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
	tone?: TButtonTone;
	size?: TButtonSize;
	busy?: boolean;
};

const toneClass = (tone: TButtonTone): string =>
	match(tone)
		.with(BUTTON_TONE.PRIMARY, (): string => "bg-teal text-white hover:bg-teal-strong shadow-sm")
		.with(BUTTON_TONE.STRONG, (): string => "bg-teal-strong text-white hover:bg-ink shadow-sm")
		.with(BUTTON_TONE.SECONDARY, (): string => "bg-surface text-ink border border-line-strong hover:bg-mist")
		.with(BUTTON_TONE.GHOST, (): string => "bg-transparent text-teal-strong hover:bg-teal-soft")
		.with(
			BUTTON_TONE.DANGER,
			(): string => "bg-surface text-danger border border-danger hover:bg-danger-soft",
		)
		.exhaustive();

const sizeClass = (size: TButtonSize): string =>
	match(size)
		.with(BUTTON_SIZE.SM, (): string => "h-9 px-3 text-sm gap-1.5 rounded-sm")
		.with(BUTTON_SIZE.MD, (): string => "h-11 px-4 text-[0.95rem] gap-2 rounded-md")
		.with(BUTTON_SIZE.LG, (): string => "h-13 px-5 text-base gap-2 rounded-md")
		.with(BUTTON_SIZE.XL, (): string => "h-16 px-6 text-lg gap-3 rounded-lg")
		.exhaustive();

export const Button: FC<TButtonProps> = (props): ReactElement => {
	const {
		tone = BUTTON_TONE.PRIMARY,
		size = BUTTON_SIZE.MD,
		busy = false,
		className,
		disabled,
		children,
		...rest
	} = props;
	return (
		<button
			type="button"
			{...rest}
			disabled={disabled === true || busy}
			aria-busy={busy}
			className={`inline-flex items-center justify-center font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${toneClass(tone)} ${sizeClass(size)} ${className ?? ""}`}
		>
			{busy ? (
				<span className="h-4 w-4 motion-safe:animate-spin rounded-full border-2 border-current border-t-transparent" />
			) : null}
			{children}
		</button>
	);
};
