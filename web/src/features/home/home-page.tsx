import type { TClinicSummary } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Link } from "react-router";
import { BrandMark, LanguageToggle, SyntheticNote } from "../../components/chrome.tsx";
import { ICON, Icon } from "../../components/icon.tsx";
import { ErrorState, Skeleton } from "../../components/state-views.tsx";
import { Card } from "../../components/surface.tsx";
import { useCopy } from "../../lib/locale-context.tsx";
import { COMMON_MESSAGE } from "../../messages/common/message.ts";
import { PATIENT_MESSAGE } from "../../messages/patient/message.ts";
import { PAGE, pageOf } from "../../shared/routes.ts";
import { useClinics } from "../staff/login/use-login.ts";

export const HomePage: FC = (): ReactElement => {
	const copy = useCopy(PATIENT_MESSAGE);
	const common = useCopy(COMMON_MESSAGE);
	const clinics = useClinics();
	return (
		<div className="min-h-dvh">
			<header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
				<BrandMark />
				<LanguageToggle />
			</header>
			<main className="mx-auto max-w-5xl space-y-8 px-4 pb-12">
				<section className="rounded-xl bg-teal px-6 py-10 text-white sm:px-10">
					<p className="text-sm font-semibold uppercase tracking-wide opacity-90">{common.TAGLINE}</p>
					<h1 className="mt-3 max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">
						{copy.HOME_TITLE}
					</h1>
					<p className="mt-4 max-w-2xl text-lg opacity-95">{copy.HOME_LEAD}</p>
				</section>
				<section className="space-y-3">
					<h2 className="text-xl font-bold">{copy.HOME_CLINICS}</h2>
					{clinics.isPending ? <Skeleton lines={3} /> : null}
					{clinics.isError ? (
						<ErrorState error={clinics.error} onRetry={(): void => void clinics.refetch()} />
					) : null}
					<ul className="grid gap-4 sm:grid-cols-2">
						{A.map(
							clinics.data ?? [],
							(clinic: TClinicSummary): ReactElement => (
								<li key={clinic.id}>
									<Card className="flex h-full flex-col gap-4 p-5">
										<div>
											<p className="text-lg font-bold text-ink">{clinic.name}</p>
											<p className="text-ink-muted">{clinic.city}</p>
										</div>
										<div className="mt-auto flex flex-wrap gap-2">
											<Link
												to={pageOf.clinic(clinic.slug)}
												className="inline-flex h-11 items-center gap-2 rounded-md bg-teal px-4 font-semibold text-white hover:bg-teal-strong"
											>
												<Icon name={ICON.CALENDAR} />
												{copy.HOME_BOOK}
											</Link>
											<Link
												to={pageOf.display(clinic.slug)}
												className="inline-flex h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold text-ink hover:bg-mist"
											>
												<Icon name={ICON.TV} />
												{copy.HOME_TV}
											</Link>
										</div>
									</Card>
								</li>
							),
						)}
					</ul>
				</section>
				<Card className="flex flex-wrap items-center justify-between gap-4 p-5">
					<div>
						<p className="font-bold text-ink">{copy.HOME_STAFF}</p>
						<p className="text-ink-muted">{copy.HOME_STAFF_LEAD}</p>
					</div>
					<Link
						to={PAGE.STAFF_LOGIN}
						className="inline-flex h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold text-ink hover:bg-mist"
					>
						<Icon name={ICON.USER} />
						{copy.HOME_STAFF}
					</Link>
				</Card>
				<SyntheticNote />
			</main>
		</div>
	);
};
