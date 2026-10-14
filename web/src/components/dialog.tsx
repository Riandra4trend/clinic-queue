import { type FC, type ReactElement, type ReactNode, useEffect, useRef } from "react";
import { useCopy } from "../lib/locale-context.tsx";
import { COMMON_MESSAGE } from "../messages/common/message.ts";
import { BUTTON_TONE, Button } from "./button.tsx";

type TDialogProps = {
	open: boolean;
	title: string;
	onClose: () => void;
	children: ReactNode;
};

export const Dialog: FC<TDialogProps> = (props): ReactElement => {
	const copy = useCopy(COMMON_MESSAGE);
	const ref = useRef<HTMLDialogElement>(null);
	useEffect((): void => {
		const dialog = ref.current;
		if (dialog === null) {
			return;
		}
		if (props.open && !dialog.open) {
			dialog.showModal();
		}
		if (!props.open && dialog.open) {
			dialog.close();
		}
	}, [props.open]);
	return (
		<dialog
			ref={ref}
			onClose={props.onClose}
			className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-line bg-surface p-0 text-ink shadow-[var(--shadow-raised)] backdrop:bg-ink/40"
		>
			<div className="flex items-center justify-between border-b border-line px-5 py-4">
				<h2 className="text-lg font-semibold">{props.title}</h2>
				<Button tone={BUTTON_TONE.GHOST} onClick={props.onClose}>
					{copy.CLOSE}
				</Button>
			</div>
			<div className="space-y-4 px-5 py-5">{props.open ? props.children : null}</div>
		</dialog>
	);
};
