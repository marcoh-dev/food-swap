"use client";

import { RADIUS_STEPS, radiusLabel } from "@food-swap/shared/radius";
import type { Place } from "@food-swap/shared/types";
import { cn } from "cn";
import { useT } from "next-i18next/client";
import { useState } from "react";

import PlaceCombobox from "@/components/places/PlaceCombobox";
import { Slider } from "@/components/ui/slider";

import { useSearchPlace } from "./SearchPlaceContext";

export default function LocationRadiusSearch({
	defaultPlace = null,
	defaultRadius,
}: {
	defaultPlace?: Place | null;
	defaultRadius?: number;
}) {
	const { t } = useT();
	const [place, setPlace] = useState<Place | null>(defaultPlace);
	const searchPlace = useSearchPlace();
	const [stepIndex, setStepIndex] = useState(Math.max(RADIUS_STEPS.indexOf(defaultRadius), 0));

	const radius = RADIUS_STEPS[stepIndex];

	return (
		<div className="flex w-full flex-col gap-2">
			<PlaceCombobox
				name="place"
				valueKey="slug"
				label={t("listings.search.place")}
				defaultPlace={defaultPlace}
				useFirstSuggestion
				onPlaceChange={(newPlace) => {
					setPlace(newPlace);
					searchPlace?.setPlace(newPlace);
				}}
			/>
			<input type="hidden" name="radius" value={place && radius ? radius : ""} />
			<div className="flex items-center gap-3">
				<div className="flex flex-1 flex-col gap-1">
					<Slider
						thumbProps={{
							"aria-label": t("listings.search.radius"),
							"aria-valuetext": radiusLabel(radius),
						}}
						min={0}
						max={RADIUS_STEPS.length - 1}
						step={1}
						value={[stepIndex]}
						onValueChange={([value = 0]) => setStepIndex(value)}
						disabled={!place}
						className="py-3"
					/>
					<div
						aria-hidden="true"
						className={cn("relative mx-1.5 -mt-3 h-1.5", !place && "opacity-50")}
					>
						{RADIUS_STEPS.map((step, index) => (
							<span
								key={step ?? "area"}
								className="absolute top-0 h-full w-px -translate-x-1/2 bg-muted-foreground"
								style={{ left: `${(index / (RADIUS_STEPS.length - 1)) * 100}%` }}
							/>
						))}
					</div>
				</div>
				<span
					className="w-24 shrink-0 text-right text-xs text-muted-foreground"
					aria-hidden="true"
				>
					{radiusLabel(radius)}
				</span>
			</div>
		</div>
	);
}
