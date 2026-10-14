import type { FC, ReactElement } from "react";
import { BrandMark, LanguageToggle, LiveIndicator } from "../../../components/chrome.tsx";
import { ICON, Icon } from "../../../components/icon.tsx";
import { formatClockSeconds, formatLongDate } from "../../../lib/format.ts";
import { useCopy, useLocale } from "../../../lib/locale-context.tsx";
import type { TStreamState } from "../../../lib/use-event-stream.ts";
import { DISPLAY_MESSAGE } from "../../../messages/display/message.ts";

type TDisplayHeaderProps = {
	clinicName: string;
	now: number;
	stream: TStreamState;
	soundOn: boolean;
	onToggleSound: () => void;
	onFullscreen: () => void;
};

export const DisplayHeader: FC<TDisplayHeaderProps> = (props): ReactElement => {
	const copy = useCopy(DISPLAY_MESSAGE);
	const { locale } = useLocale();
	return (
		<header className="flex items-center justify-between gap-6 border-b border-white/15 px-8 py-4">
			<div className="flex items-center gap-5">
				<BrandMark inverted={true} compact={true} />
				<div>
					<p className="text-2xl font-bold text-tv-text">{props.clinicName}</p>
					<p className="text-base text-tv-muted">{copy.TITLE}</p>
				</div>
			</div>
			<div className="text-center">
				<p className="tabular text-4xl font-bold text-tv-text">{formatClockSeconds(props.now, locale)}</p>
				<p className="text-base text-tv-muted">{formatLongDate(props.now, locale)}</p>
			</div>
			<div className="flex items-center gap-3">
				<LiveIndicator state={props.stream} inverted={true} />
				<button
					type="button"
					onClick={props.onToggleSound}
					className="inline-flex h-10 items-center gap-2 rounded-full border border-white/25 px-4 text-sm font-semibold text-tv-text hover:bg-white/10"
				>
					<Icon name={props.soundOn ? ICON.VOLUME : ICON.VOLUME_OFF} />
					{props.soundOn ? copy.SOUND_ON : copy.SOUND_OFF}
				</button>
				<button
					type="button"
					onClick={props.onFullscreen}
					aria-label={copy.FULLSCREEN}
					className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-tv-text hover:bg-white/10"
				>
					<Icon name={ICON.EXPAND} />
				</button>
				<LanguageToggle inverted={true} />
			</div>
		</header>
	);
};
