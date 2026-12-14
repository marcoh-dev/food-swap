import { deleteUserAction } from "@/app/actions";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { getT } from "@/lib/i18n.server";

export async function UserDelete() {
	const { t } = await getT();

	return (
		<section className="my-2">
			<AlertDialog>
				<AlertDialogTrigger asChild>
					<Button variant="destructive">{t("profile.delete.button")}</Button>
				</AlertDialogTrigger>
				<AlertDialogContent>
					{/* The form is the dialog's only child, so it needs the dialog's gap itself */}
					<form action={deleteUserAction} className="grid gap-4">
						<AlertDialogHeader>
							<AlertDialogTitle>{t("profile.delete.title")}</AlertDialogTitle>
							<AlertDialogDescription>
								{t("profile.delete.message")}
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
							<Button type="submit" variant="destructive">
								{t("profile.delete.confirm")}
							</Button>
						</AlertDialogFooter>
					</form>
				</AlertDialogContent>
			</AlertDialog>
		</section>
	);
}
