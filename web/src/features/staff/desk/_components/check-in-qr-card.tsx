import { QRCodeSVG } from "qrcode.react";
import type { FC, ReactElement } from "react";
import { ICON, Icon } from "../../../../components/icon.tsx";
import { ErrorState, Skeleton } from "../../../../components/state-views.tsx";
import { Card, CardHeader } from "../../../../components/surface.tsx";
import { useCopy } from "../../../../lib/locale-context.tsx";
import { DESK_MESSAGE } from "../../../../messages/desk/message.ts";
import { absoluteUrl, pageOf } from "../../../../shared/routes.ts";
import { useCheckInQr } from "../_hooks/use-desk.ts";

const QR_SIZE = 152;

type TCheckInQrCardProps = {
	clinicId: string;
	clinicSlug: string;
};

export const CheckInQrCard: FC<TCheckInQrCardProps> = (props): ReactElement => {
	const copy = useCopy(DESK_MESSAGE);
	const { qr, secondsLeft } = useCheckInQr(props.clinicId);
	return (
		<Card>
			<CardHeader title={copy.QR_TITLE} />
			<div className="flex flex-col items-center gap-3 p-4 text-center">
				{qr.isPending ? <Skeleton lines={4} className="w-full" /> : null}
				{qr.isError ? (
					<ErrorState error={qr.error} compact={true} onRetry={(): void => void qr.refetch()} />
				) : null}
				{qr.data === undefined ? null : (
					<>
						<div className="rounded-md border border-line bg-surface p-2">
							<QRCodeSVG
								value={absoluteUrl(pageOf.checkIn(qr.data.key, props.clinicSlug))}
								size={QR_SIZE}
								marginSize={1}
							/>
						</div>
						<span className="tabular inline-flex items-center gap-1.5 text-sm font-semibold text-teal-strong">
							<Icon name={ICON.CLOCK} className="h-4 w-4" />
							{copy.QR_EXPIRES(secondsLeft)}
						</span>
					</>
				)}
				<p className="text-sm text-ink-muted">{copy.QR_BODY}</p>
			</div>
		</Card>
	);
};
