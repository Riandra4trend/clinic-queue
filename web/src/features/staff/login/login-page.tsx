import type { TClinicSummary, TDemoAccount } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { type FC, type FormEvent, type ReactElement, useState } from "react";
import { BUTTON_SIZE, BUTTON_TONE, Button } from "../../../components/button.tsx";
import { BrandMark, LanguageToggle, SyntheticNote } from "../../../components/chrome.tsx";
import { SelectField, TextField } from "../../../components/fields.tsx";
import { ErrorState } from "../../../components/state-views.tsx";
import { Badge, Card } from "../../../components/surface.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { ROLE_LABEL } from "../../../messages/labels/message.ts";
import { STAFF_MESSAGE } from "../../../messages/staff/message.ts";
import { useClinics, useDemo, useLogin } from "./use-login.ts";

export const LoginPage: FC = (): ReactElement => {
	const copy = useCopy(STAFF_MESSAGE);
	const roles = useCopy(ROLE_LABEL);
	const clinics = useClinics();
	const demo = useDemo();
	const login = useLogin();
	const [clinicSlug, setClinicSlug] = useState("");
	const [username, setUsername] = useState("");
	const [pin, setPin] = useState("");
	const slug = clinicSlug === "" ? (A.head(clinics.data ?? [])?.slug ?? "") : clinicSlug;
	const submit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		login.mutate({ clinicSlug: slug, username, pin });
	};
	const chooseAccount = (account: TDemoAccount): void => {
		setClinicSlug(account.clinicSlug);
		setUsername(account.username);
		setPin(demo.data?.pin ?? "");
	};
	return (
		<main className="mx-auto grid min-h-dvh max-w-5xl items-center gap-8 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
			<Card className="p-6 sm:p-8">
				<div className="flex items-center justify-between">
					<BrandMark />
					<LanguageToggle />
				</div>
				<h1 className="mt-8 text-2xl font-bold">{copy.LOGIN_TITLE}</h1>
				<p className="mt-1 text-ink-muted">{copy.LOGIN_LEAD}</p>
				<form className="mt-6 space-y-4" onSubmit={submit}>
					<SelectField
						label={copy.LOGIN_CLINIC}
						value={slug}
						onChange={(event): void => setClinicSlug(event.target.value)}
					>
						{A.map(
							clinics.data ?? [],
							(clinic: TClinicSummary): ReactElement => (
								<option key={clinic.slug} value={clinic.slug}>
									{clinic.name}
								</option>
							),
						)}
					</SelectField>
					<TextField
						label={copy.LOGIN_USERNAME}
						autoComplete="username"
						value={username}
						onChange={(event): void => setUsername(event.target.value)}
						required={true}
					/>
					<TextField
						label={copy.LOGIN_PIN}
						type="password"
						inputMode="numeric"
						autoComplete="current-password"
						value={pin}
						onChange={(event): void => setPin(event.target.value)}
						required={true}
					/>
					{login.isError ? <ErrorState error={login.error} compact={true} /> : null}
					<Button type="submit" size={BUTTON_SIZE.LG} className="w-full" busy={login.isPending}>
						{copy.LOGIN_SUBMIT}
					</Button>
				</form>
				<div className="mt-6">
					<SyntheticNote />
				</div>
			</Card>
			{demo.data === undefined ? null : (
				<Card className="p-6">
					<h2 className="text-lg font-semibold">{copy.LOGIN_DEMO_TITLE}</h2>
					<p className="mt-1 text-sm text-ink-muted">{copy.LOGIN_DEMO_PIN(demo.data.pin ?? "")}</p>
					<ul className="mt-4 divide-y divide-line">
						{A.map(
							demo.data.accounts,
							(account: TDemoAccount): ReactElement => (
								<li
									key={`${account.clinicSlug}-${account.username}`}
									className="flex items-center justify-between gap-3 py-2.5"
								>
									<div className="min-w-0">
										<p className="truncate font-semibold">{account.displayName}</p>
										<p className="truncate text-sm text-ink-muted">
											{account.clinicName}, <span className="font-mono">{account.username}</span>
										</p>
									</div>
									<div className="flex shrink-0 items-center gap-2">
										<Badge>{roles[account.role]}</Badge>
										<Button
											tone={BUTTON_TONE.SECONDARY}
											size={BUTTON_SIZE.SM}
											onClick={(): void => chooseAccount(account)}
										>
											{copy.LOGIN_DEMO_USE}
										</Button>
									</div>
								</li>
							),
						)}
					</ul>
				</Card>
			)}
		</main>
	);
};
