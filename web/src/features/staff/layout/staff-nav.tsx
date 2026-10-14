import type { TStaffSessionView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { NavLink } from "react-router";
import { ICON, Icon, type TIconName } from "../../../components/icon.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { STAFF_MESSAGE } from "../../../messages/staff/message.ts";
import { PAGE, pageOf } from "../../../shared/routes.ts";
import { canSupervise } from "./use-session.ts";

type TNavItem = {
	to: string;
	label: string;
	icon: TIconName;
};

type TStaffNavProps = {
	session: TStaffSessionView;
	horizontal?: boolean;
};

export const StaffNav: FC<TStaffNavProps> = (props): ReactElement => {
	const copy = useCopy(STAFF_MESSAGE);
	const supervisor = canSupervise(props.session.staff.role);
	const items: readonly TNavItem[] = A.filter(
		[
			{ to: PAGE.DESK, label: copy.NAV_DESK, icon: ICON.DESK },
			{ to: PAGE.DOCTOR, label: copy.NAV_DOCTOR, icon: ICON.STETHOSCOPE },
			{ to: PAGE.INSIGHTS, label: copy.NAV_INSIGHTS, icon: ICON.CHART },
			{ to: PAGE.AUDIT, label: copy.NAV_AUDIT, icon: ICON.HISTORY },
			{ to: PAGE.SETTINGS, label: copy.NAV_SETTINGS, icon: ICON.SETTINGS },
		],
		(item: TNavItem): boolean => supervisor || item.to !== PAGE.AUDIT,
	);
	const linkClass = (active: boolean): string =>
		`flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2.5 text-[0.95rem] font-semibold transition-colors ${active ? "bg-teal text-white" : "text-ink hover:bg-teal-soft"}`;
	return (
		<nav
			aria-label={copy.NAV_DESK}
			className={props.horizontal === true ? "flex gap-1 overflow-x-auto pb-1" : "flex flex-col gap-1"}
		>
			{A.map(
				items,
				(item: TNavItem): ReactElement => (
					<NavLink
						key={item.to}
						to={item.to}
						className={(state: { isActive: boolean }): string => linkClass(state.isActive)}
					>
						<Icon name={item.icon} />
						{item.label}
					</NavLink>
				),
			)}
			<a
				href={pageOf.display(props.session.clinic.slug)}
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2.5 text-[0.95rem] font-semibold text-teal-strong hover:bg-teal-soft"
			>
				<Icon name={ICON.TV} />
				{copy.NAV_TV}
			</a>
		</nav>
	);
};
