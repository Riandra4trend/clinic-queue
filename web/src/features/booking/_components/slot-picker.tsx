import {
	type TDoctorSlotsView,
	type TSessionSlotsView,
	type TSlotView,
	weekdayOf,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { ICON } from "../../../components/icon.tsx";
import { EmptyState, ErrorState, Skeleton } from "../../../components/state-views.tsx";
import { formatShortDay } from "../../../lib/format.ts";
import { useCopy, useLocale } from "../../../lib/locale-context.tsx";
import { SLOT_TYPE_LABEL } from "../../../messages/labels/message.ts";
import { PATIENT_MESSAGE } from "../../../messages/patient/message.ts";

type TSlotPickerProps = {
	days: readonly string[];
	date: string | null;
	workDays: readonly number[];
	slots: TDoctorSlotsView | undefined;
	loading: boolean;
	error: unknown;
	slotAt: number | null;
	onDate: (date: string) => void;
	onSlot: (slotAt: number) => void;
};

const dayClass = (selected: boolean, works: boolean): string =>
	match({ selected, works })
		.with({ selected: true }, (): string => "border-teal bg-teal text-white")
		.with({ works: true }, (): string => "border-line-strong bg-surface text-ink")
		.otherwise((): string => "border-line bg-mist text-ink-muted");

export const SlotPicker: FC<TSlotPickerProps> = (props): ReactElement => {
	const copy = useCopy(PATIENT_MESSAGE);
	const slotTypes = useCopy(SLOT_TYPE_LABEL);
	const { locale } = useLocale();
	const sessions = props.slots?.sessions ?? [];
	return (
		<div className="space-y-4">
			<div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
				{A.map(props.days, (day: string): ReactElement => {
					const works = A.includes(props.workDays, weekdayOf(day));
					const selected = day === props.date;
					return (
						<button
							key={day}
							type="button"
							data-day={day}
							aria-pressed={selected}
							onClick={(): void => props.onDate(day)}
							className={`shrink-0 rounded-md border px-3 py-2 text-sm font-semibold ${dayClass(selected, works)}`}
						>
							{formatShortDay(day, locale)}
						</button>
					);
				})}
			</div>
			{props.loading ? <Skeleton lines={3} /> : null}
			{props.error === null ? null : <ErrorState error={props.error} compact={true} />}
			{!props.loading && props.slots !== undefined && A.isEmpty(sessions) ? (
				<EmptyState icon={ICON.CALENDAR} title={copy.BOOK_NO_SESSION} />
			) : null}
			{A.map(sessions, (session: TSessionSlotsView): ReactElement => {
				const free = A.filter(session.slots, (slot: TSlotView): boolean => slot.available);
				return (
					<div key={session.scheduleId} className="space-y-2">
						<p className="text-sm text-ink-muted">
							{session.roomName}, {slotTypes[session.slotType]}, {session.startTime} - {session.endTime}.{" "}
							<span className="font-semibold text-teal-strong">
								{A.isEmpty(free) ? copy.BOOK_FULL : copy.BOOK_SLOTS_LEFT(A.length(free))}
							</span>
						</p>
						<div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
							{A.map(session.slots, (slot: TSlotView): ReactElement => {
								const selected = slot.slotAt === props.slotAt;
								return (
									<button
										key={slot.slotAt}
										type="button"
										data-slot={slot.time}
										disabled={!slot.available}
										aria-pressed={selected}
										onClick={(): void => props.onSlot(slot.slotAt)}
										className={`tabular h-11 rounded-md border text-sm font-semibold ${selected ? "border-teal bg-teal text-white" : "border-line-strong bg-surface text-ink hover:bg-teal-soft"} disabled:cursor-not-allowed disabled:border-line disabled:bg-mist disabled:text-ink-muted disabled:line-through`}
									>
										{slot.time}
									</button>
								);
							})}
						</div>
					</div>
				);
			})}
		</div>
	);
};
