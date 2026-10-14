import type { TPatientStatusView } from "@clinic-queue/contracts";
import { type FC, type ReactElement, useState } from "react";
import { BUTTON_TONE, Button } from "../../../components/button.tsx";
import { ICON, Icon } from "../../../components/icon.tsx";
import { ErrorState } from "../../../components/state-views.tsx";
import { Card } from "../../../components/surface.tsx";
import { formatLongDate, formatTime } from "../../../lib/format.ts";
import { useCopy, useLocale } from "../../../lib/locale-context.tsx";
import { COMMON_MESSAGE } from "../../../messages/common/message.ts";
import { PATIENT_MESSAGE } from "../../../messages/patient/message.ts";

type TBookedCardProps = {
	view: TPatientStatusView;
	cancelling: boolean;
	cancelError: unknown;
	onCancel: () => void;
};

export const BookedCard: FC<TBookedCardProps> = (props): ReactElement => {
	const copy = useCopy(PATIENT_MESSAGE);
	const common = useCopy(COMMON_MESSAGE);
	const { locale } = useLocale();
	const [confirming, setConfirming] = useState(false);
	const view = props.view;
	const when =
		view.scheduledAt === null
			? ""
			: `${formatLongDate(view.scheduledAt, locale)}, ${formatTime(view.scheduledAt, locale)}`;
	return (
		<Card className="overflow-hidden">
			<div className="bg-teal px-5 py-4 text-white">
				<p className="text-sm font-semibold opacity-90">{copy.STATUS_BOOKED}</p>
				<p className="ticket-glyphs mt-1 text-3xl font-extrabold">{view.bookingCode}</p>
			</div>
			<dl className="divide-y divide-line px-5">
				<div className="flex items-start gap-3 py-3">
					<Icon name={ICON.CALENDAR} className="mt-0.5 shrink-0 text-teal" />
					<div>
						<dt className="text-sm text-ink-muted">{copy.BOOKED_WHEN}</dt>
						<dd className="font-semibold text-ink">{when}</dd>
					</div>
				</div>
				<div className="flex items-start gap-3 py-3">
					<Icon name={ICON.STETHOSCOPE} className="mt-0.5 shrink-0 text-teal" />
					<div>
						<dt className="text-sm text-ink-muted">{copy.BOOKED_WHERE}</dt>
						<dd className="font-semibold text-ink">
							{view.doctorName}, {view.roomName}
						</dd>
					</div>
				</div>
			</dl>
			<div className="space-y-3 border-t border-line bg-mist/60 p-5">
				<p className="text-sm text-ink-muted">{copy.STATUS_BOOKED_HINT}</p>
				<p className="flex items-start gap-2 text-sm font-semibold text-ink">
					<Icon name={ICON.QR} className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
					{copy.BOOKED_NEXT}
				</p>
				{props.cancelError === null ? null : <ErrorState error={props.cancelError} compact={true} />}
				{confirming ? (
					<div className="space-y-3 rounded-md border border-danger/30 bg-danger-soft p-3">
						<p className="text-sm font-semibold text-danger">{copy.STATUS_CANCEL_CONFIRM}</p>
						<div className="flex gap-2">
							<Button tone={BUTTON_TONE.DANGER} busy={props.cancelling} onClick={props.onCancel}>
								{copy.STATUS_CANCEL}
							</Button>
							<Button tone={BUTTON_TONE.GHOST} onClick={(): void => setConfirming(false)}>
								{common.BACK}
							</Button>
						</div>
					</div>
				) : (
					<Button tone={BUTTON_TONE.SECONDARY} onClick={(): void => setConfirming(true)}>
						{copy.STATUS_CANCEL}
					</Button>
				)}
			</div>
		</Card>
	);
};
