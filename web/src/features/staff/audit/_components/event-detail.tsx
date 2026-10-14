import type { TQueueEventView } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { useCopy } from "../../../../lib/locale-context.tsx";
import { FLAG_LABEL, ORDER_BASIS_LABEL } from "../../../../messages/labels/message.ts";

const DETAIL_SEPARATOR = ": ";

type TEventDetailProps = {
	event: TQueueEventView;
};

export const EventDetail: FC<TEventDetailProps> = (props): ReactElement | null => {
	const bases = useCopy(ORDER_BASIS_LABEL);
	const flags = useCopy(FLAG_LABEL);
	const event = props.event;
	const parts = A.filter(
		[
			G.isNullable(event.basis) ? null : bases[event.basis],
			G.isNullable(event.flag) ? null : flags[event.flag],
			event.reason,
		],
		(part: string | null): part is string => part !== null,
	);
	return A.isEmpty(parts) ? null : (
		<span className="block text-xs text-ink-muted">{A.join(parts, DETAIL_SEPARATOR)}</span>
	);
};
