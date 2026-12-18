import { useTranslation } from "react-i18next";

import { PermissionSwitchRow } from "@/components/settings/PermissionSwitchRow";
import { useLocationAllowed } from "@/hooks/useLocationAllowed";
import { changeLocationSettings } from "@/lib/locationPermission";

export function LocationSetting() {
	const { t } = useTranslation();
	const { allowed, refresh } = useLocationAllowed();

	return (
		<PermissionSwitchRow
			label={t("profile.settings.permissions.location.label")}
			hint={t("profile.settings.permissions.location.hint")}
			value={allowed}
			onValueChange={() => {
				void changeLocationSettings().then(() => refresh());
			}}
		/>
	);
}
