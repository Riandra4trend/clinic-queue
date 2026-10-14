import { type FC, type ReactElement, useEffect } from "react";
import { Link, useRouteError } from "react-router";
import { Button } from "../components/button.tsx";
import { BrandMark } from "../components/chrome.tsx";
import { ICON, Icon } from "../components/icon.tsx";
import { Skeleton } from "../components/state-views.tsx";
import { useCopy } from "../lib/locale-context.tsx";
import { logger, WEB_LOG_EVENT } from "../lib/logger.ts";
import { COMMON_MESSAGE } from "../messages/common/message.ts";
import { PAGE } from "../shared/routes.ts";

type TFallbackProps = {
	title: string;
	body: string;
	children: ReactElement;
};

const Fallback: FC<TFallbackProps> = (props): ReactElement => (
	<main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-5 px-4 text-center">
		<BrandMark />
		<span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-soft text-amber">
			<Icon name={ICON.ALERT} className="h-7 w-7" />
		</span>
		<h1 className="text-2xl font-bold text-ink">{props.title}</h1>
		<p className="text-ink-muted">{props.body}</p>
		{props.children}
	</main>
);

export const PageLoading: FC = (): ReactElement => (
	<main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-6 px-4">
		<BrandMark />
		<Skeleton lines={3} className="w-full" />
	</main>
);

export const NotFoundPage: FC = (): ReactElement => {
	const copy = useCopy(COMMON_MESSAGE);
	return (
		<Fallback title={copy.NOT_FOUND_TITLE} body={copy.NOT_FOUND_BODY}>
			<Link to={PAGE.HOME} className="font-semibold text-teal-strong underline underline-offset-4">
				{copy.HOME}
			</Link>
		</Fallback>
	);
};

export const RouteErrorPage: FC = (): ReactElement => {
	const copy = useCopy(COMMON_MESSAGE);
	const error = useRouteError();
	useEffect((): void => {
		logger.error(WEB_LOG_EVENT.RENDER_FAILED, { error: String(error) });
	}, [error]);
	return (
		<Fallback title={copy.CRASH_TITLE} body={copy.CRASH_BODY}>
			<Button onClick={(): void => window.location.reload()}>{copy.RELOAD}</Button>
		</Fallback>
	);
};
