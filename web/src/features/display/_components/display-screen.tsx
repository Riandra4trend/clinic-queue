import type { TDisplayRoom } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { ICON, Icon } from "../../../components/icon.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { COMMON_MESSAGE } from "../../../messages/common/message.ts";
import { DISPLAY_MESSAGE } from "../../../messages/display/message.ts";
import type { TDisplayState } from "../_hooks/use-display.ts";
import type { TKiosk } from "../_hooks/use-kiosk.ts";
import { DisplayHeader } from "./display-header.tsx";
import { RoomRow } from "./room-row.tsx";
import { Spotlight } from "./spotlight.tsx";
import { StartOverlay } from "./start-overlay.tsx";

type TDisplayScreenProps = {
	display: TDisplayState;
	kiosk: TKiosk;
	started: boolean;
	onStart: () => void;
};

export const DisplayScreen: FC<TDisplayScreenProps> = (props): ReactElement => {
	const copy = useCopy(DISPLAY_MESSAGE);
	const common = useCopy(COMMON_MESSAGE);
	const display = props.display;
	const view = display.view;
	return (
		<div
			className={`flex h-dvh flex-col overflow-hidden bg-tv-bg text-tv-text ${props.kiosk.cursorHidden ? "cursor-none" : ""}`}
		>
			<DisplayHeader
				clinicName={view?.clinicName ?? common.APP_NAME}
				now={display.now}
				stream={display.stream}
				soundOn={display.announcer.enabled}
				onToggleSound={display.announcer.enabled ? display.announcer.disable : display.announcer.enable}
				onFullscreen={props.kiosk.toggleFullscreen}
			/>
			<main className="grid min-h-0 flex-1 grid-cols-[1.2fr_1fr] gap-6 px-8 py-5">
				<Spotlight
					calls={view?.recentCalls ?? []}
					rooms={view?.rooms ?? []}
					highlightSeq={display.highlightSeq}
				/>
				<ul className="flex min-h-0 flex-col gap-3 overflow-hidden">
					{A.map(
						view?.rooms ?? [],
						(room: TDisplayRoom): ReactElement => (
							<RoomRow
								key={room.roomId}
								room={room}
								highlighted={room.current?.number === display.highlightedNumber}
							/>
						),
					)}
				</ul>
			</main>
			<footer className="flex items-center justify-between gap-6 border-t border-white/15 px-8 py-3 text-tv-sm text-tv-muted">
				<p className="inline-flex items-center gap-2">
					<Icon name={ICON.SHIELD} />
					{copy.PRIVACY}
				</p>
				<p>{common.SYNTHETIC_DATA}</p>
			</footer>
			{props.started ? null : <StartOverlay onStart={props.onStart} />}
		</div>
	);
};
