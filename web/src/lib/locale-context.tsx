import {
	createContext,
	type FC,
	type ReactElement,
	type ReactNode,
	useContext,
	useMemo,
	useState,
} from "react";
import { LOCALE, type TBilingual, type TCopyShape, type TLocale, type TSameShape } from "./copy.ts";
import { readStored, STORAGE_KEY, writeStored } from "./storage.ts";

type TLocaleState = {
	locale: TLocale;
	setLocale: (locale: TLocale) => void;
};

const LocaleContext = createContext<TLocaleState>({ locale: LOCALE.ID, setLocale: (): void => undefined });

type TLocaleProviderProps = {
	children: ReactNode;
};

const initialLocale = (): TLocale => (readStored(STORAGE_KEY.LOCALE) === LOCALE.EN ? LOCALE.EN : LOCALE.ID);

export const LocaleProvider: FC<TLocaleProviderProps> = (props): ReactElement => {
	const [locale, setLocaleState] = useState<TLocale>(initialLocale);
	const value = useMemo(
		(): TLocaleState => ({
			locale,
			setLocale: (next: TLocale): void => {
				writeStored(STORAGE_KEY.LOCALE, next);
				document.documentElement.lang = next;
				setLocaleState(next);
			},
		}),
		[locale],
	);
	return <LocaleContext.Provider value={value}>{props.children}</LocaleContext.Provider>;
};

export const useLocale = (): TLocaleState => useContext(LocaleContext);

export const useCopy = <T extends TCopyShape>(copy: TBilingual<T>): TSameShape<T> => copy[useLocale().locale];
