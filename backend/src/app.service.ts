import { t } from "@food-swap/shared/i18n";
import { Injectable } from "@nestjs/common";

@Injectable()
export class AppService {
	getHello(): string {
		return `Hello from the ${t("common.appName")} backend!`;
	}
}
