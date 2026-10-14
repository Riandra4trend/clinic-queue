import { ERROR_CODE } from "@clinic-queue/contracts";
import type { FC, ReactElement } from "react";
import { Navigate, Outlet } from "react-router";
import { BUTTON_SIZE, BUTTON_TONE, Button } from "../../../components/button.tsx";
import { BrandMark, LanguageToggle, SyntheticNote } from "../../../components/chrome.tsx";
import { ICON, Icon } from "../../../components/icon.tsx";
import { ErrorState, Skeleton } from "../../../components/state-views.tsx";
import { isApiError } from "../../../lib/api-client.ts";
import { useCopy } from "../../../lib/locale-context.tsx";
import { ROLE_LABEL } from "../../../messages/labels/message.ts";
import { STAFF_MESSAGE } from "../../../messages/staff/message.ts";
import { PAGE } from "../../../shared/routes.ts";
import { StaffNav } from "./staff-nav.tsx";
import { useLogout, useSessionQuery } from "./use-session.ts";

export const StaffLayout: FC = (): ReactElement => {
	const copy = useCopy(STAFF_MESSAGE);
	const roles = useCopy(ROLE_LABEL);
	const session = useSessionQuery();
	const logout = useLogout();
	if (session.isPending) {
		return <Skeleton lines={6} className="mx-auto max-w-3xl p-10" />;
	}
	if (session.isError) {
		return isApiError(session.error) && session.error.code === ERROR_CODE.UNAUTHENTICATED ? (
			<Navigate to={PAGE.STAFF_LOGIN} replace={true} />
		) : (
			<div className="mx-auto max-w-xl p-6">
				<ErrorState error={session.error} onRetry={(): void => void session.refetch()} />
			</div>
		);
	}
	const view = session.data;
	return (
		<div className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
			<aside className="hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-6 lg:p-5">
				<BrandMark />
				<div className="rounded-md bg-mist p-3">
					<p className="font-semibold text-ink">{view.clinic.name}</p>
					<p className="text-sm text-ink-muted">{view.clinic.city}</p>
				</div>
				<StaffNav session={view} />
				<div className="mt-auto space-y-3">
					<div className="flex items-center gap-3">
						<span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-soft text-teal-strong">
							<Icon name={ICON.USER} />
						</span>
						<div className="min-w-0">
							<p className="truncate text-sm font-semibold">{view.staff.displayName}</p>
							<p className="text-xs text-ink-muted">{roles[view.staff.role]}</p>
						</div>
					</div>
					<div className="flex items-center justify-between gap-2">
						<LanguageToggle />
						<Button tone={BUTTON_TONE.GHOST} size={BUTTON_SIZE.SM} onClick={(): void => logout.mutate()}>
							<Icon name={ICON.LOGOUT} className="h-4 w-4" />
							{copy.LOGOUT}
						</Button>
					</div>
					<SyntheticNote />
				</div>
			</aside>
			<header className="space-y-3 border-b border-line bg-surface px-4 py-3 lg:hidden">
				<div className="flex items-center justify-between gap-3">
					<BrandMark compact={true} />
					<p className="min-w-0 flex-1 truncate font-semibold">{view.clinic.name}</p>
					<LanguageToggle />
				</div>
				<StaffNav session={view} horizontal={true} />
			</header>
			<main className="min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
				<Outlet context={view} />
			</main>
		</div>
	);
};
