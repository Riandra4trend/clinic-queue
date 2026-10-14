import type { TFlagView, TStaffTicketView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, MouseEvent, ReactElement } from "react";
import { ICON, Icon } from "../../../../components/icon.tsx";
import { TicketNumber, WaitText } from "../../../../components/queue-bits.tsx";
import { BADGE_TONE, Badge } from "../../../../components/surface.tsx";
import { useCopy } from "../../../../lib/locale-context.tsx";
import { DESK_MESSAGE } from "../../../../messages/desk/message.ts";
import { FLAG_LABEL, ORDER_BASIS_LABEL } from "../../../../messages/labels/message.ts";
import { STAFF_MESSAGE } from "../../../../messages/staff/message.ts";

export const TICKET_MENU = {
	FLAG: "flag",
	TRANSFER: "transfer",
	CANCEL: "cancel",
	STATUS_QR: "status_qr",
} as const;
export type TTicketMenu = (typeof TICKET_MENU)[keyof typeof TICKET_MENU];

type TTicketRowProps = {
	ticket: TStaffTicketView;
	onAction?: (action: TTicketMenu, ticket: TStaffTicketView) => void;
};

const DETAILS_SELECTOR = "details";

const closeMenu = (event: MouseEvent<HTMLButtonElement>): void => {
	event.currentTarget.closest(DETAILS_SELECTOR)?.removeAttribute("open");
};

export const TicketRow: FC<TTicketRowProps> = (props): ReactElement => {
	const desk = useCopy(DESK_MESSAGE);
	const staff = useCopy(STAFF_MESSAGE);
	const basis = useCopy(ORDER_BASIS_LABEL);
	const flags = useCopy(FLAG_LABEL);
	const ticket = props.ticket;
	const onAction = props.onAction;
	const menu: readonly (readonly [TTicketMenu, string])[] = [
		[TICKET_MENU.FLAG, desk.ACTION_FLAG],
		[TICKET_MENU.TRANSFER, desk.ACTION_TRANSFER],
		[TICKET_MENU.STATUS_QR, desk.ACTION_STATUS_QR],
		[TICKET_MENU.CANCEL, desk.ACTION_CANCEL],
	];
	return (
		<li className="flex items-start gap-2.5 py-2.5">
			<span className="tabular mt-0.5 w-5 shrink-0 text-right text-sm font-semibold text-ink-muted">
				{ticket.position}
			</span>
			<div className="min-w-0 flex-1">
				<div className="flex items-baseline gap-2">
					<TicketNumber value={ticket.number} className="text-base text-ink" />
					<span className="truncate font-semibold text-ink">{ticket.patientName}</span>
				</div>
				<div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
					<Badge>{basis[ticket.orderBasis]}</Badge>
					{A.map(
						ticket.flags,
						(flag: TFlagView): ReactElement => (
							<Badge key={flag.flag} tone={BADGE_TONE.TEAL}>
								<Icon name={ICON.STAR} className="h-3.5 w-3.5" />
								{desk.FLAGGED(flags[flag.flag], flag.offsetMinutes)}
							</Badge>
						),
					)}
					<span className={`inline-flex items-center gap-1 ${ticket.wait === null ? "text-amber" : ""}`}>
						<Icon name={ICON.CLOCK} className="h-4 w-4" />
						{ticket.wait === null ? (
							staff.WAIT_UNKNOWN
						) : (
							<WaitText wait={ticket.wait} className="whitespace-nowrap" />
						)}
					</span>
				</div>
			</div>
			{onAction === undefined ? null : (
				<details className="relative shrink-0">
					<summary
						aria-label={desk.ACTIONS}
						className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-sm text-ink-muted hover:bg-mist hover:text-ink"
					>
						<Icon name={ICON.MORE} />
					</summary>
					<div className="absolute right-0 z-10 mt-1 w-52 overflow-hidden rounded-md border border-line bg-surface py-1 shadow-[var(--shadow-raised)]">
						{A.map(
							menu,
							([action, label]): ReactElement => (
								<button
									key={action}
									type="button"
									onClick={(event: MouseEvent<HTMLButtonElement>): void => {
										closeMenu(event);
										onAction(action, ticket);
									}}
									className={`block w-full px-3 py-2 text-left text-sm font-medium hover:bg-mist ${action === TICKET_MENU.CANCEL ? "text-danger" : "text-ink"}`}
								>
									{label}
								</button>
							),
						)}
					</div>
				</details>
			)}
		</li>
	);
};
