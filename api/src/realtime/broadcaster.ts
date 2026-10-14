import { A } from "@mobily/ts-belt";

export type TSubscriber<TMessage> = (message: TMessage) => void;
export type TUnsubscribe = () => void;

export type TBroadcaster<TMessage> = {
	subscribe: (channel: string, subscriber: TSubscriber<TMessage>) => TUnsubscribe;
	publish: (channel: string, message: TMessage) => number;
	subscriberCount: (channel: string) => number;
};

export type TFailureHandler = (channel: string, error: unknown) => void;

export const createBroadcaster = <TMessage>(onFailure: TFailureHandler): TBroadcaster<TMessage> => {
	const channels = new Map<string, Set<TSubscriber<TMessage>>>();
	const subscribersOf = (channel: string): readonly TSubscriber<TMessage>[] =>
		Array.from(channels.get(channel) ?? []);
	return {
		subscribe: (channel: string, subscriber: TSubscriber<TMessage>): TUnsubscribe => {
			const set = channels.get(channel) ?? new Set<TSubscriber<TMessage>>();
			set.add(subscriber);
			channels.set(channel, set);
			return (): void => {
				set.delete(subscriber);
				if (set.size === 0) {
					channels.delete(channel);
				}
			};
		},
		publish: (channel: string, message: TMessage): number =>
			A.length(
				A.filter(subscribersOf(channel), (subscriber: TSubscriber<TMessage>): boolean => {
					try {
						subscriber(message);
						return true;
					} catch (error) {
						onFailure(channel, error);
						return false;
					}
				}),
			),
		subscriberCount: (channel: string): number => channels.get(channel)?.size ?? 0,
	};
};

export const CHANNEL = {
	display: (clinicId: string): string => `display:${clinicId}`,
	staff: (clinicId: string): string => `staff:${clinicId}`,
	patient: (clinicId: string): string => `patient:${clinicId}`,
} as const;
