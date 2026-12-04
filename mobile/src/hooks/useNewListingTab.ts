import { usePathname, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";

import { HOME_ROUTE } from "@/lib/routes";
import { cancelTabSnapshot, scheduleTabSnapshot, setTabSnapshotsEnabled } from "@/lib/tabSnapshot";

const TAB_ROUTES = ["/listings", "/favorites", "/chats", "/me"] as const;

type TabRoute = (typeof TAB_ROUTES)[number];

function isTabRoute(pathname: string): pathname is TabRoute {
	return TAB_ROUTES.some((route) => route === pathname);
}

/**
 * On iOS, the Neu tab opens the listing form as a modal over itself, with a screenshot of the
 * previous tab below it (lib/tabSnapshot.ts). Once the form (or the new listing opened after it)
 * closes, the app switches back to that tab. The tab is really selected: a blocked tab makes the
 * iOS 26+ tab bar slide to it and back. On Android, only a link to /new lands on the tab.
 */
export function useNewListingTab(isLoggedIn: boolean) {
	const pathname = usePathname();
	const router = useRouter();
	const previousTab = useRef<TabRoute>(HOME_ROUTE);
	const formOpened = useRef(false);

	// Logged out, the Neu tab opens the login instead, so no screenshots are needed
	useEffect(() => {
		setTabSnapshotsEnabled(Platform.OS === "ios" && isLoggedIn);
	}, [isLoggedIn]);

	useEffect(() => {
		if (isTabRoute(pathname)) {
			previousTab.current = pathname;
			// Also when the form led straight to a tab, so the next tap on Neu opens it again
			formOpened.current = false;
			scheduleTabSnapshot();
			return;
		}
		cancelTabSnapshot();
		if (pathname !== "/new") return;

		if (formOpened.current) {
			formOpened.current = false;
			router.navigate(previousTab.current);
		} else {
			formOpened.current = true;
			router.push("/listings/new");
		}
	}, [pathname, router]);
}
