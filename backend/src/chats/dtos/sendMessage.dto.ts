import { CHAT_MESSAGE_MAX_LENGTH } from "@food-swap/shared/chat-messages";
import { t } from "@food-swap/shared/i18n";
import { Transform, TransformFnParams } from "class-transformer";
import { IsNotEmpty, IsString, MaxLength } from "class-validator";

const trim = ({ value }: TransformFnParams): unknown =>
	typeof value === "string" ? value.trim() : value;

export class SendMessageDto {
	@Transform(trim)
	@IsString()
	@IsNotEmpty({ message: t("chats.input.required") })
	@MaxLength(CHAT_MESSAGE_MAX_LENGTH)
	content!: string;
}
