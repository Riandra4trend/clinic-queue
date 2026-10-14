CREATE TABLE clinics (
	id TEXT PRIMARY KEY,
	slug TEXT NOT NULL UNIQUE,
	code TEXT NOT NULL,
	name TEXT NOT NULL,
	city TEXT NOT NULL,
	timezone TEXT NOT NULL,
	policy_json TEXT NOT NULL,
	created_at INTEGER NOT NULL
);

CREATE TABLE doctors (
	id TEXT PRIMARY KEY,
	clinic_id TEXT NOT NULL REFERENCES clinics (id),
	name TEXT NOT NULL,
	specialty TEXT NOT NULL,
	active INTEGER NOT NULL DEFAULT 1,
	created_at INTEGER NOT NULL
);
CREATE INDEX doctors_clinic ON doctors (clinic_id);

CREATE TABLE rooms (
	id TEXT PRIMARY KEY,
	clinic_id TEXT NOT NULL REFERENCES clinics (id),
	code TEXT NOT NULL,
	name TEXT NOT NULL,
	ticket_prefix TEXT NOT NULL,
	active INTEGER NOT NULL DEFAULT 1,
	created_at INTEGER NOT NULL,
	UNIQUE (clinic_id, code),
	UNIQUE (clinic_id, ticket_prefix)
);

CREATE TABLE schedules (
	id TEXT PRIMARY KEY,
	clinic_id TEXT NOT NULL REFERENCES clinics (id),
	doctor_id TEXT NOT NULL REFERENCES doctors (id),
	room_id TEXT NOT NULL REFERENCES rooms (id),
	weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
	start_minute INTEGER NOT NULL,
	end_minute INTEGER NOT NULL,
	slot_minutes INTEGER NOT NULL,
	slot_type TEXT NOT NULL,
	active INTEGER NOT NULL DEFAULT 1,
	created_at INTEGER NOT NULL,
	CHECK (start_minute < end_minute)
);
CREATE INDEX schedules_clinic_weekday ON schedules (clinic_id, weekday);

CREATE TABLE staff (
	id TEXT PRIMARY KEY,
	clinic_id TEXT NOT NULL REFERENCES clinics (id),
	username TEXT NOT NULL,
	display_name TEXT NOT NULL,
	role TEXT NOT NULL,
	doctor_id TEXT REFERENCES doctors (id),
	pin_hash TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	UNIQUE (clinic_id, username)
);

CREATE TABLE patients (
	id TEXT PRIMARY KEY,
	clinic_id TEXT NOT NULL REFERENCES clinics (id),
	full_name TEXT NOT NULL,
	phone TEXT,
	birth_year INTEGER,
	whatsapp_consent INTEGER NOT NULL DEFAULT 0,
	created_at INTEGER NOT NULL
);
CREATE INDEX patients_clinic ON patients (clinic_id);

CREATE TABLE appointments (
	id TEXT PRIMARY KEY,
	clinic_id TEXT NOT NULL REFERENCES clinics (id),
	booking_code TEXT NOT NULL,
	patient_id TEXT NOT NULL REFERENCES patients (id),
	doctor_id TEXT NOT NULL REFERENCES doctors (id),
	room_id TEXT NOT NULL REFERENCES rooms (id),
	schedule_id TEXT NOT NULL REFERENCES schedules (id),
	service_date TEXT NOT NULL,
	slot_at INTEGER NOT NULL,
	slot_minutes INTEGER NOT NULL,
	slot_type TEXT NOT NULL,
	status TEXT NOT NULL,
	channel TEXT NOT NULL,
	ticket_id TEXT,
	checked_in_at INTEGER,
	created_at INTEGER NOT NULL,
	updated_at INTEGER NOT NULL,
	UNIQUE (clinic_id, booking_code)
);
CREATE INDEX appointments_clinic_date ON appointments (clinic_id, service_date);
CREATE UNIQUE INDEX appointments_one_per_slot ON appointments (clinic_id, room_id, slot_at)
	WHERE status IN ('booked', 'checked_in', 'completed');

CREATE TABLE queue_events (
	clinic_id TEXT NOT NULL REFERENCES clinics (id),
	service_date TEXT NOT NULL,
	seq INTEGER NOT NULL,
	type TEXT NOT NULL,
	payload_json TEXT NOT NULL,
	actor_type TEXT NOT NULL,
	actor_id TEXT,
	at INTEGER NOT NULL,
	request_id TEXT,
	PRIMARY KEY (clinic_id, service_date, seq)
) WITHOUT ROWID;

CREATE TABLE consultations (
	ticket_id TEXT PRIMARY KEY,
	clinic_id TEXT NOT NULL REFERENCES clinics (id),
	doctor_id TEXT,
	room_id TEXT NOT NULL,
	service_date TEXT NOT NULL,
	called_at INTEGER NOT NULL,
	ended_at INTEGER NOT NULL,
	duration_ms INTEGER NOT NULL
);
CREATE INDEX consultations_doctor ON consultations (clinic_id, doctor_id, ended_at);

CREATE TABLE audit_log (
	id TEXT PRIMARY KEY,
	clinic_id TEXT NOT NULL REFERENCES clinics (id),
	at INTEGER NOT NULL,
	actor_type TEXT NOT NULL,
	actor_id TEXT,
	action TEXT NOT NULL,
	target_type TEXT,
	target_id TEXT,
	request_id TEXT,
	details_json TEXT NOT NULL
);
CREATE INDEX audit_clinic_at ON audit_log (clinic_id, at);

CREATE TABLE outbox (
	id TEXT PRIMARY KEY,
	clinic_id TEXT NOT NULL REFERENCES clinics (id),
	created_at INTEGER NOT NULL,
	kind TEXT NOT NULL,
	channel TEXT NOT NULL,
	to_phone TEXT NOT NULL,
	body TEXT NOT NULL,
	ticket_id TEXT,
	ticket_number TEXT,
	dedupe_key TEXT NOT NULL,
	status TEXT NOT NULL,
	attempts INTEGER NOT NULL DEFAULT 0,
	sent_at INTEGER,
	UNIQUE (clinic_id, dedupe_key)
);
CREATE INDEX outbox_status ON outbox (status, created_at);
