import { QUERY_PARAM } from "@clinic-queue/contracts";
import type { FC, ReactElement } from "react";
import { Link, useSearchParams } from "react-router";
import { ICON, Icon } from "../../components/icon.tsx";
import { PatientShell } from "../../components/patient-shell.tsx";
import { TicketNumber } from "../../components/queue-bits.tsx";
import { EmptyState } from "../../components/state-views.tsx";
import { Card } from "../../components/surface.tsx";
import { useCopy } from "../../lib/locale-context.tsx";
import { PATIENT_MESSAGE } from "../../messages/patient/message.ts";
import { pageOf } from "../../shared/routes.ts";
import { CheckInForm } from "./_components/check-in-form.tsx";
import { useSelfCheckIn } from "./_hooks/use-self-check-in.ts";

export const CheckInPage: FC = (): ReactElement => {
	const copy = useCopy(PATIENT_MESSAGE);
	const [search] = useSearchParams();
	const key = search.get(QUERY_PARAM.CHECK_IN_KEY) ?? "";
	const state = useSelfCheckIn(key, search.get(QUERY_PARAM.CLINIC) ?? "");
	const clinic = state.clinic.data;
	const result = state.checkIn.data;
	return (
		<PatientShell title={clinic?.clinic.name ?? copy.CHECKIN_TITLE} subtitle={copy.CHECKIN_TITLE}>
			{key === "" ? <EmptyState icon={ICON.QR} title={copy.CHECKIN_MISSING_KEY} /> : null}
			{key !== "" && result === undefined ? <CheckInForm state={state} rooms={clinic?.rooms ?? []} /> : null}
			{result === undefined ? null : (
				<Card className="space-y-4 p-6 text-center">
					<span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-soft text-teal-strong">
						<Icon name={ICON.CHECK} className="h-6 w-6" />
					</span>
					<p className="text-lg font-bold">{copy.CHECKIN_DONE}</p>
					<TicketNumber value={result.ticketNumber} className="block text-7xl text-ink" />
					<p className="text-lg font-semibold text-ink-muted">{result.roomName}</p>
					<Link
						to={pageOf.status(result.statusToken)}
						className="inline-flex h-12 items-center gap-2 rounded-md bg-teal px-5 font-semibold text-white hover:bg-teal-strong"
					>
						{copy.BOOKED_OPEN_STATUS}
						<Icon name={ICON.ARROW_RIGHT} />
					</Link>
				</Card>
			)}
		</PatientShell>
	);
};
