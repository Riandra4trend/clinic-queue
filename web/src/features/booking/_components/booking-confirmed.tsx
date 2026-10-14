import type { TBookingConfirmation } from "@clinic-queue/contracts";
import { QRCodeSVG } from "qrcode.react";
import type { FC, ReactElement } from "react";
import { Link } from "react-router";
import { ICON, Icon } from "../../../components/icon.tsx";
import { Card } from "../../../components/surface.tsx";
import { formatLongDate, formatTime } from "../../../lib/format.ts";
import { useCopy, useLocale } from "../../../lib/locale-context.tsx";
import { PATIENT_MESSAGE } from "../../../messages/patient/message.ts";
import { absoluteUrl, pageOf } from "../../../shared/routes.ts";

const QR_SIZE = 168;

type TBookingConfirmedProps = {
	confirmation: TBookingConfirmation;
};

export const BookingConfirmed: FC<TBookingConfirmedProps> = (props): ReactElement => {
	const copy = useCopy(PATIENT_MESSAGE);
	const { locale } = useLocale();
	const confirmation = props.confirmation;
	const statusPath = pageOf.status(confirmation.statusToken);
	return (
		<Card className="overflow-hidden">
			<div className="flex items-center gap-3 bg-teal px-5 py-4 text-white">
				<Icon name={ICON.CHECK} className="h-7 w-7" />
				<div>
					<p className="text-lg font-bold">{copy.BOOKED_TITLE}</p>
					<p className="text-sm opacity-90">
						{copy.BOOKED_CODE} <span className="ticket-glyphs font-bold">{confirmation.bookingCode}</span>
					</p>
				</div>
			</div>
			<dl className="space-y-3 px-5 py-4">
				<div>
					<dt className="text-sm text-ink-muted">{copy.BOOKED_WHEN}</dt>
					<dd className="font-semibold">
						{formatLongDate(confirmation.slotAt, locale)}, {formatTime(confirmation.slotAt, locale)}
					</dd>
				</div>
				<div>
					<dt className="text-sm text-ink-muted">{copy.BOOKED_WHERE}</dt>
					<dd className="font-semibold">
						{confirmation.doctorName}, {confirmation.roomName}
					</dd>
				</div>
			</dl>
			<div className="flex flex-col items-center gap-3 border-t border-line bg-mist/60 px-5 py-5 text-center">
				<QRCodeSVG value={absoluteUrl(statusPath)} size={QR_SIZE} marginSize={2} />
				<p className="text-sm text-ink-muted">{copy.BOOKED_SAVE_QR}</p>
				<p className="text-sm font-semibold text-ink">{copy.BOOKED_NEXT}</p>
				<Link
					to={statusPath}
					className="inline-flex h-12 items-center gap-2 rounded-md bg-teal px-5 font-semibold text-white hover:bg-teal-strong"
				>
					{copy.BOOKED_OPEN_STATUS}
					<Icon name={ICON.ARROW_RIGHT} />
				</Link>
			</div>
		</Card>
	);
};
