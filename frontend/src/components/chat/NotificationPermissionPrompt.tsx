"use client";

import { useT } from "next-i18next/client";
import { useEffect } from "react";
import { toast } from "sonner";

import {
	dismissPermissionPrompt,
	PERMISSION_TOAST_ID,
	setNotificationsTurnedOff,
	shouldAskForPermission,
} from "@/lib/notifications";
import { subscribeToPush } from "@/lib/webPush";

export function NotificationPermissionPrompt() {
	const { t } = useT();
	useEffect(() => {
		if (!shouldAskForPermission()) return;

		toast(t("chats.push.question"), {
			id: PERMISSION_TOAST_ID,
			description: t("chats.push.text"),
			duration: Infinity,
			action: {
				label: t("chats.push.enable"),
				onClick: async () => {
					const permission = await Notification.requestPermission();
					if (permission === "granted") {
						setNotificationsTurnedOff(false);
						void subscribeToPush();
					}
					// Prompt closed without a choice → treat like "Später"
					if (permission === "default") dismissPermissionPrompt();
				},
			},
			cancel: {
				label: t("chats.push.later"),
				onClick: dismissPermissionPrompt,
			},
		});
	}, [t]);

	return null;
}
