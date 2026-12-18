import { View } from "react-native";

import { RequireLogin } from "@/components/RequireLogin";
import { LocationSetting } from "@/components/settings/LocationSetting";
import { NotificationsSetting } from "@/components/settings/NotificationsSetting";
import { PUSH_SUPPORTED } from "@/lib/pushNotifications";

export default function Permissions() {
	return (
		<RequireLogin>
			<View className="flex-1 gap-7 bg-background px-5 pt-4">
				{PUSH_SUPPORTED && <NotificationsSetting />}
				<LocationSetting />
			</View>
		</RequireLogin>
	);
}
