import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { LOCALE, type TLocale } from "../lib/copy.ts";
import { useCopy, useLocale } from "../lib/locale-context.tsx";
import { STREAM_STATE, type TStreamState } from "../lib/use-event-stream.ts";
import { COMMON_MESSAGE } from "../messages/common/message.ts";

const LOCALES: readonly TLocale[] = [LOCALE.ID, LOCALE.EN];

type TLanguageToggleProps = {
	inverted?: boolean;
};

type TToggleTone = {
	selected: string;
	idle: string;
};

const toggleTone = (inverted: boolean): TToggleTone =>
	inverted
		? { selected: "bg-tv-text text-tv-bg", idle: "text-tv-muted hover:bg-white/10" }
		: { selected: "bg-teal text-white", idle: "text-ink-muted hover:bg-teal-soft" };

export const LanguageToggle: FC<TLanguageToggleProps> = (props): ReactElement => {
	const copy = useCopy(COMMON_MESSAGE);
	const { locale, setLocale } = useLocale();
	const tone = toggleTone(props.inverted === true);
	return (
		<fieldset
			className="inline-flex items-center rounded-full border border-line p-0.5"
			aria-label={copy.LANGUAGE_LABEL}
		>
			{A.map(
				LOCALES,
				(option: TLocale): ReactElement => (
					<button
						key={option}
						type="button"
						aria-pressed={locale === option}
						onClick={(): void => setLocale(option)}
						className={`h-8 min-w-10 rounded-full px-2.5 text-xs font-bold ${locale === option ? tone.selected : tone.idle}`}
					>
						{option === LOCALE.ID ? copy.LANGUAGE_ID : copy.LANGUAGE_EN}
					</button>
				),
			)}
		</fieldset>
	);
};

type TLiveIndicatorProps = {
	state: TStreamState;
	inverted?: boolean;
	compact?: boolean;
};

type TIndicatorTone = {
	text: string;
	dot: string;
};

const LIVE_DOT = "animate-live bg-teal ring-4 ring-teal-soft";

const indicatorTone = (live: boolean, inverted: boolean): TIndicatorTone =>
	match({ live, inverted })
		.with({ live: true, inverted: true }, (): TIndicatorTone => ({ text: "text-tv-muted", dot: LIVE_DOT }))
		.with({ live: true, inverted: false }, (): TIndicatorTone => ({ text: "text-ink-muted", dot: LIVE_DOT }))
		.with(
			{ live: false, inverted: true },
			(): TIndicatorTone => ({ text: "text-tv-notice", dot: "bg-tv-notice" }),
		)
		.with({ live: false, inverted: false }, (): TIndicatorTone => ({ text: "text-amber", dot: "bg-amber" }))
		.exhaustive();

export const LiveIndicator: FC<TLiveIndicatorProps> = (props): ReactElement => {
	const copy = useCopy(COMMON_MESSAGE);
	const label = match(props.state)
		.with(STREAM_STATE.LIVE, (): string => copy.LIVE)
		.with(STREAM_STATE.CONNECTING, (): string => copy.CONNECTING)
		.with(STREAM_STATE.RECONNECTING, (): string => copy.RECONNECTING)
		.exhaustive();
	const tone = indicatorTone(props.state === STREAM_STATE.LIVE, props.inverted === true);
	return (
		<span className={`inline-flex items-center gap-2 text-sm font-semibold ${tone.text}`} aria-live="polite">
			<span className={`h-2.5 w-2.5 rounded-full ${tone.dot}`} />
			<span className={props.compact === true ? "sr-only" : undefined}>{label}</span>
		</span>
	);
};

type TBrandMarkProps = {
	inverted?: boolean;
	compact?: boolean;
};

export const BrandMark: FC<TBrandMarkProps> = (props): ReactElement => {
	const copy = useCopy(COMMON_MESSAGE);
	return (
		<span className="inline-flex items-center gap-2.5">
			<svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden={true}>
				<rect width="32" height="32" rx="9" className="fill-teal" />
				<path
					d="M9 11.5h14M9 16h9M9 20.5h5"
					className="stroke-white"
					strokeWidth="2.6"
					strokeLinecap="round"
				/>
				<circle cx="23" cy="20.5" r="3" className="fill-coral" />
			</svg>
			{props.compact === true ? null : (
				<span
					className={`text-lg font-bold tracking-tight ${props.inverted === true ? "text-tv-text" : "text-ink"}`}
				>
					{copy.APP_NAME}
				</span>
			)}
		</span>
	);
};

export const SyntheticNote: FC = (): ReactElement => {
	const copy = useCopy(COMMON_MESSAGE);
	return (
		<p className="text-xs text-ink-muted">
			{copy.SYNTHETIC_DATA} {copy.VERSION(__APP_VERSION__)}
		</p>
	);
};
