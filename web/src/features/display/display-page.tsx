import { QUERY_PARAM } from "@clinic-queue/contracts";
import { type FC, type ReactElement, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { PAGE_PARAM } from "../../shared/routes.ts";
import { DisplayScreen } from "./_components/display-screen.tsx";
import { useDisplay } from "./_hooks/use-display.ts";
import { useKiosk } from "./_hooks/use-kiosk.ts";

export const DisplayPage: FC = (): ReactElement => {
	const params = useParams();
	const [search] = useSearchParams();
	const display = useDisplay(params[PAGE_PARAM.SLUG] ?? "", search.get(QUERY_PARAM.ROOMS));
	const kiosk = useKiosk();
	const [started, setStarted] = useState(false);
	const start = (): void => {
		display.announcer.enable();
		kiosk.keepAwake();
		setStarted(true);
	};
	return <DisplayScreen display={display} kiosk={kiosk} started={started} onStart={start} />;
};
