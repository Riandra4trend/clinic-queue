import type { TPublicDoctorView, TSlotType } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { ICON, Icon } from "../../../components/icon.tsx";
import { Badge } from "../../../components/surface.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { SLOT_TYPE_LABEL } from "../../../messages/labels/message.ts";

type TDoctorPickerProps = {
	doctors: readonly TPublicDoctorView[];
	selected: string | null;
	onSelect: (doctorId: string) => void;
};

export const DoctorPicker: FC<TDoctorPickerProps> = (props): ReactElement => {
	const slotTypes = useCopy(SLOT_TYPE_LABEL);
	return (
		<ul className="grid gap-2 sm:grid-cols-2">
			{A.map(props.doctors, (doctor: TPublicDoctorView): ReactElement => {
				const selected = doctor.id === props.selected;
				return (
					<li key={doctor.id}>
						<button
							type="button"
							aria-pressed={selected}
							onClick={(): void => props.onSelect(doctor.id)}
							className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors ${selected ? "border-teal bg-teal-soft ring-2 ring-teal" : "border-line bg-surface hover:border-line-strong"}`}
						>
							<span
								className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${selected ? "bg-teal text-white" : "bg-mist text-teal-strong"}`}
							>
								<Icon name={ICON.STETHOSCOPE} />
							</span>
							<span className="min-w-0">
								<span className="block font-semibold text-ink">{doctor.name}</span>
								<span className="block text-sm text-ink-muted">{doctor.specialty}</span>
								<span className="mt-1.5 flex flex-wrap gap-1">
									{A.map(
										doctor.slotTypes,
										(slotType: TSlotType): ReactElement => (
											<Badge key={slotType}>{slotTypes[slotType]}</Badge>
										),
									)}
								</span>
							</span>
						</button>
					</li>
				);
			})}
		</ul>
	);
};
