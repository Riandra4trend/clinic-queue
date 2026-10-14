export const PAGE = {
	HOME: "/",
	CLINIC: "/klinik/:slug",
	STATUS: "/s/:token",
	CHECK_IN: "/check-in",
	DISPLAY: "/tv/:slug",
	STAFF: "/staff",
	STAFF_LOGIN: "/staff/masuk",
	DESK: "/staff/meja",
	DOCTOR: "/staff/dokter",
	INSIGHTS: "/staff/wawasan",
	AUDIT: "/staff/audit",
	SETTINGS: "/staff/pengaturan",
	ANY: "*",
} as const;

export const PAGE_PARAM = {
	SLUG: "slug",
	TOKEN: "token",
} as const;

export const pageOf = {
	clinic: (slug: string): string => `/klinik/${encodeURIComponent(slug)}`,
	status: (token: string): string => `/s/${encodeURIComponent(token)}`,
	display: (slug: string): string => `/tv/${encodeURIComponent(slug)}`,
	checkIn: (key: string, slug: string): string =>
		`/check-in?k=${encodeURIComponent(key)}&c=${encodeURIComponent(slug)}`,
} as const;

export const absoluteUrl = (path: string): string => `${window.location.origin}${path}`;
