import type { TWaitRange } from "@clinic-queue/contracts";
import type { FC, ReactElement } from "react";
import { useCopy } from "../lib/locale-context.tsx";
import { COMMON_MESSAGE } from "../messages/common/message.ts";

const SHORT_WAIT_MINUTES = 5;

type TTicketNumberProps = {
	value: string;
	className?: string;
};

export const TicketNumber: FC<TTicketNumberProps> = (props): ReactElement => (
	<span className={`ticket-glyphs font-extrabold leading-none ${props.className ?? ""}`}>{props.value}</span>
);

export const useWaitText = (wait: TWaitRange): string => {
	const copy = useCopy(COMMON_MESSAGE);
	return wait.lowMinutes === 0
		? copy.UNDER_MINUTES(Math.max(wait.highMinutes, SHORT_WAIT_MINUTES))
		: copy.MINUTES_RANGE(wait.lowMinutes, wait.highMinutes);
};

type TWaitTextProps = {
	wait: TWaitRange;
	className?: string;
};

export const WaitText: FC<TWaitTextProps> = (props): ReactElement => (
	<span className={`tabular ${props.className ?? ""}`}>{useWaitText(props.wait)}</span>
);
