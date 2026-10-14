import { PATIENT_PHASE, type TPatientStatusView } from "@clinic-queue/contracts";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { ICON, Icon } from "../../../components/icon.tsx";
import { TicketNumber } from "../../../components/queue-bits.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { PATIENT_MESSAGE } from "../../../messages/patient/message.ts";

type TStatusHeroProps = {
	view: TPatientStatusView;
};

export const StatusHero: FC<TStatusHeroProps> = (props): ReactElement => {
	const copy = useCopy(PATIENT_MESSAGE);
	const view = props.view;
	const called = view.phase === PATIENT_PHASE.CALLED;
	const note = match(view.phase)
		.with(PATIENT_PHASE.CALLED, (): string => copy.STATUS_CALLED_BODY(view.roomName ?? ""))
		.with(PATIENT_PHASE.IN_SERVICE, (): string => copy.STATUS_IN_SERVICE)
		.with(PATIENT_PHASE.DONE, (): string => copy.STATUS_DONE)
		.with(PATIENT_PHASE.CANCELLED, (): string => copy.STATUS_CANCELLED)
		.with(PATIENT_PHASE.CLOSED, (): string => copy.STATUS_CLOSED)
		.with(
			PATIENT_PHASE.WAITING,
			PATIENT_PHASE.MISSED,
			PATIENT_PHASE.BOOKED,
			(): string => view.roomName ?? "",
		)
		.exhaustive();
	return (
		<section
			className={`overflow-hidden rounded-xl border bg-surface shadow-[var(--shadow-card)] ${called ? "animate-call border-coral" : "border-line"}`}
			aria-live="assertive"
		>
			{called ? (
				<div className="flex items-center gap-3 bg-coral-soft px-5 py-3 text-ink">
					<span className="h-3 w-3 rounded-full bg-coral" />
					<p className="text-lg font-extrabold">{copy.STATUS_CALLED_TITLE}</p>
				</div>
			) : null}
			<div className={`px-5 py-6 text-center ${called ? "border-t-8 border-coral" : ""}`}>
				<p className="text-sm font-semibold uppercase tracking-wide text-ink-muted">{copy.STATUS_TICKET}</p>
				<TicketNumber value={view.ticketNumber ?? ""} className="mt-2 block text-[5.5rem] text-ink" />
				<p
					className={`mt-3 inline-flex items-center gap-2 text-xl font-bold ${called ? "text-ink" : "text-ink-muted"}`}
				>
					<Icon name={called ? ICON.DOOR : ICON.USER} />
					{note}
				</p>
				{view.doctorName === null ? null : <p className="mt-1 text-base text-ink-muted">{view.doctorName}</p>}
			</div>
		</section>
	);
};
