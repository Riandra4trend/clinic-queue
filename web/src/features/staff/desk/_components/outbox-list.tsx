import type { TOutboxMessageView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { BUTTON_SIZE, BUTTON_TONE, Button } from "../../../../components/button.tsx";
import { ICON, Icon } from "../../../../components/icon.tsx";
import { EmptyState, ErrorState, Skeleton } from "../../../../components/state-views.tsx";
import { addServiceDays, formatTime } from "../../../../lib/format.ts";
import { useCopy, useLocale } from "../../../../lib/locale-context.tsx";
import { DESK_MESSAGE } from "../../../../messages/desk/message.ts";
import { useOutbox, useReminders } from "../_hooks/use-desk.ts";

type TOutboxListProps = {
	clinicId: string;
	serviceDate: string;
};

export const OutboxList: FC<TOutboxListProps> = (props): ReactElement => {
	const copy = useCopy(DESK_MESSAGE);
	const { locale } = useLocale();
	const outbox = useOutbox(props.clinicId);
	const reminders = useReminders(props.clinicId);
	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-line bg-surface p-4">
				<p className="max-w-xl text-sm text-ink-muted">{copy.OUTBOX_HINT}</p>
				<div className="flex items-center gap-3">
					{reminders.isSuccess ? (
						<span className="text-sm font-semibold text-teal-strong">
							{copy.REMINDERS_DONE(reminders.data.sent)}
						</span>
					) : null}
					<Button
						size={BUTTON_SIZE.SM}
						tone={BUTTON_TONE.SECONDARY}
						busy={reminders.isPending}
						onClick={(): void => reminders.mutate(addServiceDays(props.serviceDate, 1))}
					>
						{copy.REMINDERS}
					</Button>
				</div>
			</div>
			{outbox.isPending ? <Skeleton lines={5} /> : null}
			{outbox.isError ? (
				<ErrorState error={outbox.error} onRetry={(): void => void outbox.refetch()} />
			) : null}
			{outbox.data !== undefined && A.isEmpty(outbox.data) ? (
				<EmptyState icon={ICON.CHAT} title={copy.OUTBOX_EMPTY} />
			) : null}
			<ul className="grid gap-3 xl:grid-cols-2">
				{A.map(
					outbox.data ?? [],
					(message: TOutboxMessageView): ReactElement => (
						<li key={message.id} className="rounded-lg border border-line bg-surface p-4">
							<div className="flex items-center justify-between gap-3 text-sm">
								<span className="inline-flex items-center gap-2 font-semibold text-ink">
									<Icon name={ICON.CHAT} className="h-4 w-4 text-teal" />
									{message.toMasked}
								</span>
								<span className="tabular text-ink-muted">{formatTime(message.at, locale)}</span>
							</div>
							<p className="mt-2 rounded-md bg-teal-soft/60 px-3 py-2 text-sm leading-relaxed text-ink">
								{message.body}
							</p>
						</li>
					),
				)}
			</ul>
		</div>
	);
};
