import type { FC, ReactElement } from "react";
import { BUTTON_SIZE, BUTTON_TONE, Button } from "../../../components/button.tsx";
import { ICON, Icon } from "../../../components/icon.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { DISPLAY_MESSAGE } from "../../../messages/display/message.ts";

type TStartOverlayProps = {
	onStart: () => void;
};

export const StartOverlay: FC<TStartOverlayProps> = (props): ReactElement => {
	const copy = useCopy(DISPLAY_MESSAGE);
	return (
		<div className="fixed inset-0 z-20 flex items-center justify-center bg-tv-bg/85 backdrop-blur-sm">
			<div className="max-w-xl rounded-xl bg-surface p-10 text-center text-ink shadow-[var(--shadow-raised)]">
				<span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal-soft text-teal-strong">
					<Icon name={ICON.VOLUME} className="h-8 w-8" />
				</span>
				<h1 className="mt-5 text-3xl font-bold">{copy.START_TITLE}</h1>
				<p className="mt-3 text-lg text-ink">{copy.START_BODY}</p>
				<Button
					tone={BUTTON_TONE.STRONG}
					size={BUTTON_SIZE.XL}
					className="mt-8 w-full"
					onClick={props.onStart}
				>
					{copy.START_BUTTON}
				</Button>
			</div>
		</div>
	);
};
