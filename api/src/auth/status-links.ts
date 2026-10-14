import { endOfServiceDay } from "@clinic-queue/contracts";
import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TTokenService } from "./tokens.ts";

export const STATUS_PAGE_PATH = "/s/";

export type TStatusLinkTarget = {
	serviceDate: string;
	ticketId: string | null;
	appointmentId: string | null;
};

export type TStatusLink = {
	token: string;
	url: string;
	expiresAt: number;
};

export type TStatusLinks = {
	issue: (clinic: TClinic, target: TStatusLinkTarget) => TStatusLink;
};

export const createStatusLinks = (tokens: TTokenService, publicBaseUrl: string): TStatusLinks => ({
	issue: (clinic: TClinic, target: TStatusLinkTarget): TStatusLink => {
		const expiresAt = endOfServiceDay(target.serviceDate, clinic.timezone);
		const token = tokens.issueStatus(
			{ cid: clinic.id, d: target.serviceDate, t: target.ticketId, a: target.appointmentId },
			expiresAt,
		);
		return { token, url: `${publicBaseUrl}${STATUS_PAGE_PATH}${token}`, expiresAt };
	},
});
