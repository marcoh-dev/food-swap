import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Notice } from "@/components/Notice";

type Props = {
	message: string;
	children?: ReactNode;
};

export function ServerErrorNotice({ message, children }: Props) {
	const { t } = useTranslation();
	return (
		<Notice
			icon={{ ios: "exclamationmark.circle", android: "error" }}
			variant="destructive"
			title={t("common.appUnreachable")}
			message={message}
		>
			{children}
		</Notice>
	);
}
