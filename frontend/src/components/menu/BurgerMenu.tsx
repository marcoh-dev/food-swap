import { Menu } from "lucide-react";

import { UnreadChatsBadge } from "@/components/chat/UnreadChatsBadge";
import { ModeToggle } from "@/components/menu/ModeToggle";
import { Button } from "@/components/ui/button";
import * as SheetParts from "@/components/ui/sheet";
import { AuthLink } from "@/components/user/AuthLink";
import { UserLogout } from "@/components/user/UserLogout";
import { getT } from "@/lib/i18n.server";
import { getCurrentUser } from "@/lib/users.service";

import { MenuSheetContent } from "./MenuSheetContent";
import NavLink from "./NavLink";

export default async function BurgerMenu() {
	// app/error.tsx does not catch errors here, so show the logged-out header instead
	const currentUser = await getCurrentUser().catch(() => null);
	const isLoggedIn = currentUser !== null;
	const { t } = await getT();

	return (
		<div className="flex">
			<SheetParts.Sheet>
				<SheetParts.SheetTrigger asChild>
					<Button
						type="button"
						variant="ghost"
						size="icon-lg"
						className="relative size-auto p-1"
					>
						<Menu
							className="size-9"
							strokeWidth={2}
							nonScalingStroke
							aria-hidden="true"
						/>
						<span className="sr-only">{t("nav.openMenu")}</span>
						<UnreadChatsBadge className="absolute -top-1 -right-1" />
					</Button>
				</SheetParts.SheetTrigger>

				<MenuSheetContent className="w-full">
					<nav className="flex flex-1 flex-col gap-8 p-4 pt-14">
						<ul className="flex flex-col gap-2">
							<li>
								<SheetParts.SheetClose asChild>
									<NavLink href="/listings">{t("nav.allListings")}</NavLink>
								</SheetParts.SheetClose>
							</li>

							<li>
								<SheetParts.SheetClose asChild>
									<NavLink href="/listings/new">
										{t("listings.form.newTitle")}
									</NavLink>
								</SheetParts.SheetClose>
							</li>
							<li>
								<SheetParts.SheetClose asChild>
									<NavLink href="/chats">
										{t("nav.myChats")}{" "}
										<UnreadChatsBadge className="ml-1 align-middle" />
									</NavLink>
								</SheetParts.SheetClose>
							</li>
							<li>
								<SheetParts.SheetClose asChild>
									<NavLink href="/favorites">{t("nav.tabs.favorites")}</NavLink>
								</SheetParts.SheetClose>
							</li>
						</ul>

						<ul className="flex flex-col gap-2">
							<li>
								<SheetParts.SheetClose asChild>
									<NavLink
										href="/me"
										activeHref={
											currentUser ? `/users/${currentUser.id}` : undefined
										}
									>
										{t("nav.myProfile")}
									</NavLink>
								</SheetParts.SheetClose>
							</li>
							{isLoggedIn ? (
								<li>
									<UserLogout />
								</li>
							) : (
								<>
									<li>
										<SheetParts.SheetClose asChild>
											<AuthLink href="/login">
												{t("auth.login.title")}
											</AuthLink>
										</SheetParts.SheetClose>
									</li>
									<li>
										<SheetParts.SheetClose asChild>
											<AuthLink href="/registration">
												{t("auth.registration.title")}
											</AuthLink>
										</SheetParts.SheetClose>
									</li>
								</>
							)}
						</ul>

						<ul className="flex flex-col gap-2">
							<li>
								<SheetParts.SheetClose asChild>
									<NavLink href="/about">{t("nav.about")}</NavLink>
								</SheetParts.SheetClose>
							</li>
						</ul>
						<div className="mt-auto border-t pt-4">
							<ModeToggle />
						</div>
					</nav>
				</MenuSheetContent>
			</SheetParts.Sheet>
		</div>
	);
}
