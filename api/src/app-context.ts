import { appointmentRepo, type TAppointmentRepo } from "./appointments/appointment-repo.ts";
import { createAppointmentViews, type TAppointmentViews } from "./appointments/appointment-views.ts";
import { createBookingService, type TBookingService } from "./appointments/booking-service.ts";
import { createCheckInService, type TCheckInService } from "./appointments/check-in-service.ts";
import { patientRepo, type TPatientRepo } from "./appointments/patient-repo.ts";
import { createPatientStatus, type TPatientStatus } from "./appointments/patient-status.ts";
import { createSelfCheckIn, type TSelfCheckIn } from "./appointments/self-check-in.ts";
import { createSlotService, type TSlotService } from "./appointments/slot-service.ts";
import { createActivityViews, type TActivityViews } from "./audit/activity-views.ts";
import { createAuditLog, type TAuditLog } from "./audit/audit-log.ts";
import { auditRepo } from "./audit/audit-repo.ts";
import { createAuthService, type TAuthService } from "./auth/auth-service.ts";
import { createStatusLinks, type TStatusLinks } from "./auth/status-links.ts";
import { createTokenService, type TTokenService } from "./auth/tokens.ts";
import { createCatalogService, type TCatalogService } from "./catalog/catalog-service.ts";
import { clinicRepo, type TClinicRepo } from "./catalog/clinic-repo.ts";
import { doctorRepo, type TDoctorRepo } from "./catalog/doctor-repo.ts";
import { roomRepo, type TRoomRepo } from "./catalog/room-repo.ts";
import { scheduleRepo, type TScheduleRepo } from "./catalog/schedule-repo.ts";
import { staffRepo, type TStaffRepo } from "./catalog/staff-repo.ts";
import { createInsightsService, type TInsightsService } from "./insights/insights-service.ts";
import { createDispatcher, type TDispatcher } from "./notify/dispatcher.ts";
import { createNotificationWriter } from "./notify/notification-writer.ts";
import type { TNotifier } from "./notify/notifier.ts";
import { outboxRepo, type TOutboxRepo } from "./notify/outbox-repo.ts";
import { createReminders, type TReminders } from "./notify/reminders.ts";
import type { TClock } from "./platform/clock.ts";
import type { TConfig } from "./platform/config.ts";
import type { TDb } from "./platform/db/database.ts";
import type { TIdSource } from "./platform/ids.ts";
import type { TLogger } from "./platform/logger.ts";
import { consultationRepo } from "./queue-app/consultation-repo.ts";
import { createDayPlanner } from "./queue-app/day-plan.ts";
import { queueEventRepo } from "./queue-app/queue-event-repo.ts";
import { createQueueReader, type TQueueReader } from "./queue-app/queue-reader.ts";
import { createQueueService, type TQueueService } from "./queue-app/queue-service.ts";
import { createQueueStore } from "./queue-app/queue-store.ts";
import { createReadModelWriter } from "./queue-app/read-models.ts";
import { createReplayService, type TReplayService } from "./queue-app/replay-service.ts";
import { createBroadcaster } from "./realtime/broadcaster.ts";
import { createQueueFanout, type TQueueFanout } from "./realtime/queue-fanout.ts";
import { LOG_EVENT } from "./shared/log-events.ts";

export type TAppDeps = {
	config: TConfig;
	db: TDb;
	clock: TClock;
	logger: TLogger;
	ids: TIdSource;
	notifier: TNotifier;
};

export type TAppContext = TAppDeps & {
	clinics: TClinicRepo;
	doctors: TDoctorRepo;
	rooms: TRoomRepo;
	schedules: TScheduleRepo;
	staff: TStaffRepo;
	patients: TPatientRepo;
	appointments: TAppointmentRepo;
	outbox: TOutboxRepo;
	tokens: TTokenService;
	links: TStatusLinks;
	audit: TAuditLog;
	fanout: TQueueFanout;
	dispatcher: TDispatcher;
	queue: TQueueService;
	reader: TQueueReader;
	auth: TAuthService;
	slots: TSlotService;
	booking: TBookingService;
	checkIns: TCheckInService;
	selfCheckIn: TSelfCheckIn;
	patientStatus: TPatientStatus;
	catalog: TCatalogService;
	insights: TInsightsService;
	replay: TReplayService;
	appointmentViews: TAppointmentViews;
	activity: TActivityViews;
	reminders: TReminders;
};

export const createAppContext = (deps: TAppDeps): TAppContext => {
	const { db, clock, ids, logger } = deps;
	const clinics = clinicRepo(db);
	const doctors = doctorRepo(db);
	const rooms = roomRepo(db);
	const schedules = scheduleRepo(db);
	const staff = staffRepo(db);
	const patients = patientRepo(db);
	const appointments = appointmentRepo(db);
	const consultations = consultationRepo(db);
	const outbox = outboxRepo(db);
	const audits = auditRepo(db);
	const tokens = createTokenService(deps.config.secret, clock);
	const links = createStatusLinks(tokens, deps.config.publicBaseUrl);
	const audit = createAuditLog(audits, ids, clock);
	const fanout = createQueueFanout(
		createBroadcaster((channel: string, error: unknown): void =>
			logger.warn(LOG_EVENT.SSE_SEND_FAILED, { channel, error }),
		),
	);
	const dispatcher = createDispatcher(outbox, deps.notifier, clock, logger);
	const store = createQueueStore(queueEventRepo(db));
	const notifications = createNotificationWriter({ patients, outbox, links, ids });
	const queue = createQueueService({
		db,
		clock,
		logger,
		store,
		planner: createDayPlanner({ rooms, schedules, appointments }),
		readModels: createReadModelWriter({ appointments, consultations }),
		notifications,
		audit,
		fanout,
		afterCommit: dispatcher.schedule,
	});
	const reader = createQueueReader({ clock, doctors, patients, consultations });
	const slots = createSlotService({ clock, doctors, schedules, appointments, store });
	const checkIns = createCheckInService({ db, clock, ids, patients, appointments, queue, links });
	return {
		...deps,
		clinics,
		doctors,
		rooms,
		schedules,
		staff,
		patients,
		appointments,
		outbox,
		tokens,
		links,
		audit,
		fanout,
		dispatcher,
		queue,
		reader,
		auth: createAuthService({ clinics, staff, tokens, audit, clock }),
		slots,
		booking: createBookingService({
			db,
			clock,
			ids,
			doctors,
			patients,
			appointments,
			slots,
			queue,
			notifications,
			links,
			audit,
		}),
		checkIns,
		selfCheckIn: createSelfCheckIn({ clock, tokens, clinics, appointments, patients, checkIns }),
		patientStatus: createPatientStatus({
			db,
			clock,
			tokens,
			clinics,
			doctors,
			rooms,
			appointments,
			store,
			queue,
			reader,
			audit,
		}),
		catalog: createCatalogService({ clock, ids, doctors, rooms, schedules, audit }),
		insights: createInsightsService({ clock, doctors, schedules, appointments, consultations }),
		replay: createReplayService({ store, reader, staff }),
		appointmentViews: createAppointmentViews({ appointments, patients, doctors, rooms }),
		activity: createActivityViews({ audit: audits, outbox, staff }),
		reminders: createReminders({
			db,
			clock,
			appointments,
			patients,
			notifications,
			audit,
			afterCommit: dispatcher.schedule,
		}),
	};
};
