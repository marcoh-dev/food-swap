import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { Screen } from "@/components/Screen";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { HOME_ROUTE } from "@/lib/routes";

export default function NotFound() {
	const { t } = useTranslation();
	const router = useRouter();

	return (
		<Screen>
			<Text variant="h2">{t("common.pageNotFound.title")}</Text>
			<Text variant="muted">{t("common.pageNotFound.text")}</Text>
			<Button onPress={() => router.replace(HOME_ROUTE)}>
				<Text>{t("listings.notFound.back")}</Text>
			</Button>
		</Screen>
	);
}
