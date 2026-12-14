import { useTranslation } from "react-i18next";

import { RequireLogin } from "@/components/RequireLogin";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/ui/text";

export default function Favorites() {
	const { t } = useTranslation();
	return (
		<RequireLogin>
			<Screen>
				<Text variant="h2">{t("nav.tabs.favorites")}</Text>
			</Screen>
		</RequireLogin>
	);
}
