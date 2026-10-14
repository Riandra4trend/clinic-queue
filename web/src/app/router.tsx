import type { FC } from "react";
import { createBrowserRouter, Navigate } from "react-router";
import { PAGE } from "../shared/routes.ts";
import { NotFoundPage, PageLoading, RouteErrorPage } from "./fallback-pages.tsx";

type TLazyPage = { Component: () => Promise<FC> };

const lazyPage = (load: () => Promise<FC>): TLazyPage => ({ Component: load });

export const createAppRouter = (): ReturnType<typeof createBrowserRouter> =>
	createBrowserRouter([
		{
			errorElement: <RouteErrorPage />,
			hydrateFallbackElement: <PageLoading />,
			children: [
				{
					path: PAGE.HOME,
					lazy: lazyPage(async (): Promise<FC> => (await import("../features/home/home-page.tsx")).HomePage),
				},
				{
					path: PAGE.CLINIC,
					lazy: lazyPage(
						async (): Promise<FC> => (await import("../features/booking/booking-page.tsx")).BookingPage,
					),
				},
				{
					path: PAGE.STATUS,
					lazy: lazyPage(
						async (): Promise<FC> => (await import("../features/status/status-page.tsx")).StatusPage,
					),
				},
				{
					path: PAGE.CHECK_IN,
					lazy: lazyPage(
						async (): Promise<FC> => (await import("../features/check-in/check-in-page.tsx")).CheckInPage,
					),
				},
				{
					path: PAGE.DISPLAY,
					lazy: lazyPage(
						async (): Promise<FC> => (await import("../features/display/display-page.tsx")).DisplayPage,
					),
				},
				{
					path: PAGE.STAFF_LOGIN,
					lazy: lazyPage(
						async (): Promise<FC> => (await import("../features/staff/login/login-page.tsx")).LoginPage,
					),
				},
				{
					path: PAGE.STAFF,
					lazy: lazyPage(
						async (): Promise<FC> => (await import("../features/staff/layout/staff-layout.tsx")).StaffLayout,
					),
					children: [
						{ index: true, element: <Navigate to={PAGE.DESK} replace={true} /> },
						{
							path: PAGE.DESK,
							lazy: lazyPage(
								async (): Promise<FC> => (await import("../features/staff/desk/desk-page.tsx")).DeskPage,
							),
						},
						{
							path: PAGE.DOCTOR,
							lazy: lazyPage(
								async (): Promise<FC> =>
									(await import("../features/staff/doctor/doctor-page.tsx")).DoctorPage,
							),
						},
						{
							path: PAGE.INSIGHTS,
							lazy: lazyPage(
								async (): Promise<FC> =>
									(await import("../features/staff/insights/insights-page.tsx")).InsightsPage,
							),
						},
						{
							path: PAGE.AUDIT,
							lazy: lazyPage(
								async (): Promise<FC> => (await import("../features/staff/audit/audit-page.tsx")).AuditPage,
							),
						},
						{
							path: PAGE.SETTINGS,
							lazy: lazyPage(
								async (): Promise<FC> =>
									(await import("../features/staff/settings/settings-page.tsx")).SettingsPage,
							),
						},
					],
				},
				{ path: PAGE.ANY, element: <NotFoundPage /> },
			],
		},
	]);
