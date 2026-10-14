import { A } from "@mobily/ts-belt";
import { useCallback, useRef, useState } from "react";
import { SPEECH_LANGUAGE } from "../../messages/display/speech.ts";
import { logger, WEB_LOG_EVENT } from "../logger.ts";
import { createSerialQueue, type TSerialQueue } from "./serial-queue.ts";

const CHIME_NOTES: readonly number[] = [784, 659, 523];
const NOTE_SECONDS = 0.32;
const PEAK_GAIN = 0.28;
const SPEECH_DELAY_MS = 1100;
const SPEECH_RATE = 0.88;
const SPEECH_TIMEOUT_MS = 9000;
const LANGUAGE_PREFIX = "id";

export type TAnnouncer = {
	enabled: boolean;
	enable: () => void;
	disable: () => void;
	announce: (text: string) => void;
};

type TAnnouncement = {
	context: AudioContext;
	text: string;
};

const playChime = (context: AudioContext): void => {
	A.forEachWithIndex(CHIME_NOTES, (index: number, frequency: number): void => {
		const start = context.currentTime + index * NOTE_SECONDS;
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		oscillator.type = "sine";
		oscillator.frequency.setValueAtTime(frequency, start);
		gain.gain.setValueAtTime(0, start);
		gain.gain.linearRampToValueAtTime(PEAK_GAIN, start + 0.03);
		gain.gain.exponentialRampToValueAtTime(0.001, start + NOTE_SECONDS * 1.6);
		oscillator.connect(gain).connect(context.destination);
		oscillator.start(start);
		oscillator.stop(start + NOTE_SECONDS * 1.7);
	});
};

const pause = (milliseconds: number): Promise<void> =>
	new Promise<void>((resolve): void => {
		window.setTimeout(resolve, milliseconds);
	});

const speak = (text: string): Promise<void> =>
	new Promise<void>((resolve): void => {
		if (!("speechSynthesis" in window)) {
			resolve();
			return;
		}
		const utterance = new SpeechSynthesisUtterance(text);
		utterance.lang = SPEECH_LANGUAGE;
		utterance.rate = SPEECH_RATE;
		utterance.voice =
			A.find(window.speechSynthesis.getVoices(), (voice: SpeechSynthesisVoice): boolean =>
				voice.lang.toLowerCase().startsWith(LANGUAGE_PREFIX),
			) ?? null;
		utterance.onend = (): void => resolve();
		utterance.onerror = (): void => resolve();
		window.setTimeout(resolve, SPEECH_TIMEOUT_MS);
		window.speechSynthesis.speak(utterance);
	});

const announceOnce = async (announcement: TAnnouncement): Promise<void> => {
	playChime(announcement.context);
	await pause(SPEECH_DELAY_MS);
	await speak(announcement.text);
};

const reportFailure = (error: unknown): void => {
	logger.warn(WEB_LOG_EVENT.SPEECH_FAILED, { error: String(error) });
};

export const useAnnouncer = (): TAnnouncer => {
	const [enabled, setEnabled] = useState(false);
	const audio = useRef<AudioContext | null>(null);
	const [queue] = useState((): TSerialQueue<TAnnouncement> => createSerialQueue(announceOnce, reportFailure));
	const enable = useCallback((): void => {
		audio.current ??= new AudioContext();
		void audio.current.resume();
		setEnabled(true);
	}, []);
	const disable = useCallback((): void => setEnabled(false), []);
	const announce = useCallback(
		(text: string): void => {
			if (enabled && audio.current !== null) {
				queue.push({ context: audio.current, text });
			}
		},
		[enabled, queue],
	);
	return { enabled, enable, disable, announce };
};
