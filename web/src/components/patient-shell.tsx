import type { FC, ReactElement, ReactNode } from "react";
import { Link } from "react-router";
import { PAGE } from "../shared/routes.ts";
import { BrandMark, LanguageToggle, SyntheticNote } from "./chrome.tsx";

type TPatientShellProps = {
	title: string;
	subtitle?: string;
	status?: ReactNode;
	children: ReactNode;
	wide?: boolean;
};

export const PatientShell: FC<TPatientShellProps> = (props): ReactElement => (
	<div className="min-h-dvh bg-mist">
		<header className="border-b border-line bg-surface">
			<div
				className={`mx-auto flex items-center justify-between gap-3 px-4 py-3 ${props.wide === true ? "max-w-5xl" : "max-w-xl"}`}
			>
				<Link to={PAGE.HOME} className="shrink-0">
					<BrandMark compact={true} />
				</Link>
				<div className="min-w-0 flex-1">
					<p className="truncate text-base font-bold text-ink">{props.title}</p>
					{props.subtitle === undefined ? null : (
						<p className="truncate text-sm text-ink-muted">{props.subtitle}</p>
					)}
				</div>
				{props.status}
				<LanguageToggle />
			</div>
		</header>
		<main
			className={`mx-auto space-y-4 px-4 py-5 text-[1.0625rem] ${props.wide === true ? "max-w-5xl" : "max-w-xl"}`}
		>
			{props.children}
			<footer className="pt-2">
				<SyntheticNote />
			</footer>
		</main>
	</div>
);
