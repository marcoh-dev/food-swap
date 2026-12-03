import { type ToastKey, toastMessages } from "@food-swap/shared/toasts";
import { AccessibilityInfo, Platform } from "react-native";
import { toast } from "sonner-native";

/** Shows one of the toastMessages; the key as id keeps it from showing twice. */
export function showToast(key: ToastKey) {
	const { type, message } = toastMessages[key];
	toast[type](message, { id: key });
	// Android reads the toast out itself (aria-live); iOS has no live regions
	if (Platform.OS === "ios") {
		AccessibilityInfo.announceForAccessibility(message);
	}
}
