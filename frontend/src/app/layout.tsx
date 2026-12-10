import { cn } from "cn";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { I18nProvider } from "next-i18next/client";
import { Suspense } from "react";

import { ChatSocketConnector } from "@/components/chat/ChatSocketConnector";
import { NotificationPermissionPrompt } from "@/components/chat/NotificationPermissionPrompt";
import { UnreadChatsTitle } from "@/components/chat/UnreadChatsTitle";
import { WebPushSubscriber } from "@/components/chat/WebPushSubscriber";
import BurgerMenu from "@/components/menu/BurgerMenu";
import { PageSkipLink } from "@/components/shared/PageSkipLink";
import { QueryProvider } from "@/components/shared/QueryProvider";
import { SkipLink } from "@/components/shared/SkipLink";
import Toast from "@/components/shared/Toast";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { AuthSync } from "@/components/user/AuthSync";
import { i18nConfig } from "@/lib/i18n.config";
import { getT } from "@/lib/i18n.server";
import { getCurrentUser } from "@/lib/users.service";

import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
	subsets: ["latin"],
	variable: "--font-jetbrains-mono",
});

const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
	const { t } = await getT();
	return {
		title: {
			template: `%s | ${t("common.appName")}`,
			default: t("common.appName"),
		},
		description: t("nav.description"),
	};
}

export const viewport: Viewport = {
	interactiveWidget: "resizes-content",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
	// app/error.tsx does not catch errors here, so show the logged-out header instead
	const currentUser = await getCurrentUser().catch(() => null);
	const { t } = await getT();

	return (
		<html
			lang="de"
			className={cn(
				"scroll-pt-header",
				jetbrainsMono.variable,
				geistSans.variable,
				geistMono.variable,
			)}
			suppressHydrationWarning
		>
			<body className="text-body">
				<I18nProvider
					language={i18nConfig.fallbackLng}
					resources={i18nConfig.resources}
					defaultNS={i18nConfig.defaultNS}
				>
					<QueryProvider>
						<SkipLink href="#main">{t("nav.skipToContent")}</SkipLink>
						<PageSkipLink />
						<ChatSocketConnector userId={currentUser?.id ?? null} />
						<AuthSync userId={currentUser?.id ?? null} />
						<ThemeProvider
							attribute="class"
							defaultTheme="system"
							enableSystem
							disableTransitionOnChange
						>
							<header className="sticky top-0 z-50 h-header border-b bg-background/85 text-foreground backdrop-blur-md">
								<div className="mx-auto flex h-full w-full max-w-7xl flex-row items-center justify-between p-3 sm:p-[1em]">
									<Link
										href="/"
										aria-label={t("nav.home")}
										className="flex items-center gap-5 text-h1 no-underline"
									>
										<Image
											src="/icon.svg"
											alt=""
											width="50"
											height="44"
											loading="eager"
											className="block"
										/>
										{t("common.appName")}
									</Link>
									<BurgerMenu />
								</div>
							</header>
							<main id="main" className="mx-auto w-full max-w-7xl p-3 sm:p-[1em]">
								{children}
							</main>
							<Toaster />
							{currentUser && (
								<>
									<NotificationPermissionPrompt />
									<WebPushSubscriber />
									<UnreadChatsTitle />
								</>
							)}
							<Suspense>
								<Toast />
							</Suspense>
						</ThemeProvider>
					</QueryProvider>
				</I18nProvider>
			</body>
		</html>
	);
}
