import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";

export type TTab = {
	id: string;
	label: string;
	count?: number;
};

type TTabsProps = {
	tabs: readonly TTab[];
	active: string;
	onChange: (id: string) => void;
	label: string;
};

export const Tabs: FC<TTabsProps> = (props): ReactElement => (
	<div
		role="tablist"
		aria-label={props.label}
		className="mb-4 flex gap-1 overflow-x-auto border-b border-line"
	>
		{A.map(props.tabs, (tab: TTab): ReactElement => {
			const selected = tab.id === props.active;
			return (
				<button
					key={tab.id}
					type="button"
					role="tab"
					aria-selected={selected}
					onClick={(): void => props.onChange(tab.id)}
					className={`-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-[3px] px-4 py-2.5 text-[0.95rem] font-semibold ${selected ? "border-teal text-ink" : "border-transparent text-ink-muted hover:text-ink"}`}
				>
					{tab.label}
					{tab.count === undefined ? null : (
						<span
							className={`tabular rounded-full px-2 py-0.5 text-xs ${selected ? "bg-teal text-white" : "bg-mist text-ink-muted"}`}
						>
							{tab.count}
						</span>
					)}
				</button>
			);
		})}
	</div>
);
