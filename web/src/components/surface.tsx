import type { FC, HTMLAttributes, ReactElement, ReactNode } from "react";
import { match } from "ts-pattern";

export const Card: FC<HTMLAttributes<HTMLElement>> = (props): ReactElement => {
	const { className, ...rest } = props;
	return (
		<section
			className={`rounded-lg border border-line bg-surface shadow-[var(--shadow-card)] ${className ?? ""}`}
			{...rest}
		/>
	);
};

type TCardHeaderProps = {
	title: string;
	subtitle?: string;
	action?: ReactNode;
};

export const CardHeader: FC<TCardHeaderProps> = (props): ReactElement => (
	<header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
		<div className="min-w-0">
			<h2 className="text-base font-semibold text-ink">{props.title}</h2>
			{props.subtitle === undefined ? null : (
				<p className="mt-0.5 text-sm text-ink-muted">{props.subtitle}</p>
			)}
		</div>
		{props.action}
	</header>
);

export const BADGE_TONE = {
	NEUTRAL: "neutral",
	TEAL: "teal",
	AMBER: "amber",
	CORAL: "coral",
	DANGER: "danger",
} as const;
export type TBadgeTone = (typeof BADGE_TONE)[keyof typeof BADGE_TONE];

type TBadgeProps = {
	tone?: TBadgeTone;
	children: ReactNode;
	className?: string;
};

const badgeClass = (tone: TBadgeTone): string =>
	match(tone)
		.with(BADGE_TONE.NEUTRAL, (): string => "bg-mist text-ink-muted border-line")
		.with(BADGE_TONE.TEAL, (): string => "bg-teal-soft text-ink border-teal/30")
		.with(BADGE_TONE.AMBER, (): string => "bg-amber-soft text-amber-ink border-amber/30")
		.with(BADGE_TONE.CORAL, (): string => "bg-coral-soft text-ink border-coral")
		.with(BADGE_TONE.DANGER, (): string => "bg-danger-soft text-danger border-danger/30")
		.exhaustive();

export const Badge: FC<TBadgeProps> = (props): ReactElement => (
	<span
		className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass(props.tone ?? BADGE_TONE.NEUTRAL)} ${props.className ?? ""}`}
	>
		{props.children}
	</span>
);

type TStatProps = {
	label: string;
	value: number | string;
	tone?: TBadgeTone;
};

export const Stat: FC<TStatProps> = (props): ReactElement => (
	<div className="rounded-lg border border-line bg-surface px-4 py-3 shadow-[var(--shadow-card)]">
		<p className="text-sm text-ink-muted">{props.label}</p>
		<p
			className={`tabular mt-1 text-3xl font-bold ${props.tone === BADGE_TONE.AMBER ? "text-amber" : "text-ink"}`}
		>
			{props.value}
		</p>
	</div>
);
