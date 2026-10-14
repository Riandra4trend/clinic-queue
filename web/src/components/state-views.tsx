import { A } from "@mobily/ts-belt";
import type { FC, ReactElement, ReactNode } from "react";
import { useCopy } from "../lib/locale-context.tsx";
import { useErrorText } from "../lib/use-error-text.ts";
import { COMMON_MESSAGE } from "../messages/common/message.ts";
import { BUTTON_TONE, Button } from "./button.tsx";
import { ICON, Icon, type TIconName } from "./icon.tsx";

type TSkeletonProps = {
	lines?: number;
	className?: string;
};

export const Skeleton: FC<TSkeletonProps> = (props): ReactElement => {
	const copy = useCopy(COMMON_MESSAGE);
	return (
		<div role="status" aria-label={copy.LOADING} className={`space-y-3 ${props.className ?? ""}`}>
			{A.makeWithIndex(
				props.lines ?? 3,
				(index: number): ReactElement => (
					<div
						key={index}
						className="h-4 motion-safe:animate-pulse rounded-full bg-teal-soft"
						style={{ width: `${92 - index * 14}%` }}
					/>
				),
			)}
		</div>
	);
};

type TErrorStateProps = {
	error: unknown;
	onRetry?: () => void;
	compact?: boolean;
};

export const ErrorState: FC<TErrorStateProps> = (props): ReactElement => {
	const common = useCopy(COMMON_MESSAGE);
	const text = useErrorText(props.error);
	return (
		<div
			role="alert"
			className={`flex gap-3 rounded-lg border border-danger/30 bg-danger-soft text-danger ${props.compact === true ? "p-3" : "p-5"}`}
		>
			<Icon name={ICON.ALERT} className="mt-0.5 h-5 w-5 shrink-0" />
			<div className="min-w-0 space-y-2">
				<p className="font-medium">{text.message}</p>
				{text.reference === null ? null : <p className="text-sm opacity-90">{text.reference}</p>}
				{props.onRetry === undefined ? null : (
					<Button tone={BUTTON_TONE.DANGER} onClick={props.onRetry}>
						{common.RETRY}
					</Button>
				)}
			</div>
		</div>
	);
};

type TEmptyStateProps = {
	icon: TIconName;
	title: string;
	body?: string;
	action?: ReactNode;
};

export const EmptyState: FC<TEmptyStateProps> = (props): ReactElement => (
	<div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-line bg-mist/60 px-6 py-8 text-center">
		<span className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-soft text-teal-strong">
			<Icon name={props.icon} />
		</span>
		<p className="font-semibold text-ink">{props.title}</p>
		{props.body === undefined ? null : <p className="max-w-sm text-sm text-ink-muted">{props.body}</p>}
		{props.action}
	</div>
);

type TNoticeProps = {
	icon: TIconName;
	children: ReactNode;
	className?: string;
};

export const AmberNotice: FC<TNoticeProps> = (props): ReactElement => (
	<div
		className={`flex items-start gap-3 rounded-lg border border-amber/30 bg-amber-soft p-4 text-amber-ink ${props.className ?? ""}`}
	>
		<Icon name={props.icon} className="mt-0.5 h-5 w-5 shrink-0" />
		<div className="text-[0.95rem] font-medium">{props.children}</div>
	</div>
);
