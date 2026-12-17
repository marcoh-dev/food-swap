import { useTranslation } from "react-i18next";

import { PermissionSwitchRow } from "@/components/settings/PermissionSwitchRow";
import { useNotificationsAllowed } from "@/hooks/useNotificationsAllowed";
import { changeNotificationSettings } from "@/lib/pushNotifications";

export function NotificationsSetting() {
	const { t } = useTranslation();
	const { allowed, refresh } = useNotificationsAllowed();

	return (
		<PermissionSwitchRow
			label={t("profile.settings.permissions.push.label")}
			hint={t("profile.settings.permissions.push.hint")}
			value={allowed}
			onValueChange={() => {
				void changeNotificationSettings().then(() => refresh());
			}}
		/>
	);
}
