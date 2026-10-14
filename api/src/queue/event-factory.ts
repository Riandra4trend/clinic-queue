import type { TQueueEventType } from "@clinic-queue/contracts";
import type { TDecisionContext } from "./queue-commands.ts";
import type { TEventByType, TPayloadOf, TQueueState } from "./queue-types.ts";

export const makeEvent = <TType extends TQueueEventType>(
	state: TQueueState,
	context: TDecisionContext,
	type: TType,
	payload: TPayloadOf<TType>,
): TEventByType<TType> =>
	({
		seq: state.seq + 1,
		at: context.at,
		actor: context.actor,
		type,
		payload,
	}) as TEventByType<TType>;
