import { t } from "@food-swap/shared/i18n";
import { cn } from "cn";
import { LoaderCircleIcon } from "lucide-react";

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
	return (
		<LoaderCircleIcon
			data-slot="spinner"
			role="status"
			aria-label={t("common.loading")}
			className={cn("size-4 animate-spin", className)}
			{...props}
		/>
	);
}

export { Spinner };
