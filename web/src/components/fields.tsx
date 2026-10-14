import type { FC, InputHTMLAttributes, ReactElement, ReactNode, SelectHTMLAttributes } from "react";
import { useId } from "react";

const CONTROL =
	"h-12 w-full rounded-md border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-ink-muted/70 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/30";

type TFieldShellProps = {
	id: string;
	label: string;
	hint?: string;
	children: ReactNode;
};

const FieldShell: FC<TFieldShellProps> = (props): ReactElement => (
	<div className="space-y-1.5">
		<label htmlFor={props.id} className="block text-sm font-semibold text-ink">
			{props.label}
		</label>
		{props.children}
		{props.hint === undefined ? null : (
			<p id={`${props.id}-hint`} className="text-sm text-ink-muted">
				{props.hint}
			</p>
		)}
	</div>
);

type TTextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
	label: string;
	hint?: string;
};

export const TextField: FC<TTextFieldProps> = (props): ReactElement => {
	const { label, hint, className, ...rest } = props;
	const id = useId();
	return (
		<FieldShell id={id} label={label} hint={hint}>
			<input
				id={id}
				aria-describedby={hint === undefined ? undefined : `${id}-hint`}
				className={`${CONTROL} ${className ?? ""}`}
				{...rest}
			/>
		</FieldShell>
	);
};

type TSelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
	label: string;
	hint?: string;
};

export const SelectField: FC<TSelectFieldProps> = (props): ReactElement => {
	const { label, hint, className, children, ...rest } = props;
	const id = useId();
	return (
		<FieldShell id={id} label={label} hint={hint}>
			<select id={id} className={`${CONTROL} ${className ?? ""}`} {...rest}>
				{children}
			</select>
		</FieldShell>
	);
};

type TCheckboxProps = InputHTMLAttributes<HTMLInputElement> & {
	label: string;
	hint?: string;
};

export const Checkbox: FC<TCheckboxProps> = (props): ReactElement => {
	const { label, hint, ...rest } = props;
	const id = useId();
	return (
		<div className="flex items-start gap-3 rounded-md border border-line bg-mist/60 p-3">
			<input
				id={id}
				type="checkbox"
				className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-teal)]"
				{...rest}
			/>
			<label htmlFor={id} className="space-y-0.5">
				<span className="block text-sm font-semibold text-ink">{label}</span>
				{hint === undefined ? null : <span className="block text-sm text-ink-muted">{hint}</span>}
			</label>
		</div>
	);
};
