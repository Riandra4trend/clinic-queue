import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";

export const ICON = {
	CLOCK: "clock",
	ALERT: "alert",
	CHECK: "check",
	USER: "user",
	DOOR: "door",
	VOLUME: "volume",
	VOLUME_OFF: "volume-off",
	EXPAND: "expand",
	ARROW_RIGHT: "arrow-right",
	CALENDAR: "calendar",
	QR: "qr",
	CHAT: "chat",
	CHART: "chart",
	HISTORY: "history",
	SETTINGS: "settings",
	TV: "tv",
	LOGOUT: "logout",
	STAR: "star",
	PHONE: "phone",
	SHIELD: "shield",
	STETHOSCOPE: "stethoscope",
	DESK: "desk",
	MORE: "more",
} as const;
export type TIconName = (typeof ICON)[keyof typeof ICON];

type TIconProps = {
	name: TIconName;
	className?: string;
	label?: string;
};

const pathFor = (name: TIconName): ReactElement =>
	match(name)
		.with(ICON.CLOCK, (): ReactElement => <path d="M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />)
		.with(
			ICON.ALERT,
			(): ReactElement => (
				<path d="M12 9v4m0 4h.01M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
			),
		)
		.with(ICON.CHECK, (): ReactElement => <path d="m5 12.5 4.5 4.5L19 7.5" />)
		.with(ICON.USER, (): ReactElement => <path d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0" />)
		.with(
			ICON.DOOR,
			(): ReactElement => (
				<path d="M14 12h.01M5 21h14M7 21V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5V21" />
			),
		)
		.with(
			ICON.VOLUME,
			(): ReactElement => <path d="M11 5 6 9H3v6h3l5 4V5Zm5.5 3.5a5 5 0 0 1 0 7m2.5-10a9 9 0 0 1 0 13" />,
		)
		.with(ICON.VOLUME_OFF, (): ReactElement => <path d="M11 5 6 9H3v6h3l5 4V5Zm6 4 5 6m0-6-5 6" />)
		.with(ICON.EXPAND, (): ReactElement => <path d="M4 9V4h5M20 9V4h-5M4 15v5h5m11-5v5h-5" />)
		.with(ICON.ARROW_RIGHT, (): ReactElement => <path d="M5 12h14m-6-6 6 6-6 6" />)
		.with(
			ICON.CALENDAR,
			(): ReactElement => (
				<path d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
			),
		)
		.with(
			ICON.QR,
			(): ReactElement => (
				<path d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h2v2h-2v-2Zm4 0h2v2h-2v-2Zm-4 4h2v2h-2v-2Zm4 0h2v2h-2v-2Z" />
			),
		)
		.with(ICON.CHAT, (): ReactElement => <path d="M4 5h16v11H8l-4 4V5Z" />)
		.with(ICON.CHART, (): ReactElement => <path d="M4 20V4m0 16h16M8 16v-5m4 5V8m4 8v-3" />)
		.with(ICON.HISTORY, (): ReactElement => <path d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4m5-1v5l3 2" />)
		.with(
			ICON.SETTINGS,
			(): ReactElement => (
				<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" />
			),
		)
		.with(ICON.TV, (): ReactElement => <path d="M4 6h16v11H4V6Zm4 15h8m-4-4v4" />)
		.with(ICON.LOGOUT, (): ReactElement => <path d="M15 4h4v16h-4M10 8l-4 4 4 4m-4-4h11" />)
		.with(
			ICON.STAR,
			(): ReactElement => (
				<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z" />
			),
		)
		.with(
			ICON.PHONE,
			(): ReactElement => (
				<path d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm3 15h2" />
			),
		)
		.with(
			ICON.SHIELD,
			(): ReactElement => <path d="M12 3 5 6v5c0 4.5 3 8.4 7 10 4-1.6 7-5.5 7-10V6l-7-3Zm-3 9 2 2 4-4" />,
		)
		.with(
			ICON.STETHOSCOPE,
			(): ReactElement => (
				<path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v2a5 5 0 0 0 10 0v-2m0 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
			),
		)
		.with(ICON.DESK, (): ReactElement => <path d="M3 8h18M5 8v12m14-12v12M9 4h6v4H9V4Zm-4 9h14" />)
		.with(ICON.MORE, (): ReactElement => <path d="M6 12h.01M12 12h.01M18 12h.01" strokeWidth={3} />)
		.exhaustive();

export const Icon: FC<TIconProps> = (props): ReactElement => (
	<svg
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		strokeWidth={2}
		strokeLinecap="round"
		strokeLinejoin="round"
		className={props.className ?? "h-5 w-5"}
		role={props.label === undefined ? undefined : "img"}
		aria-hidden={props.label === undefined ? true : undefined}
		aria-label={props.label}
	>
		{pathFor(props.name)}
	</svg>
);
