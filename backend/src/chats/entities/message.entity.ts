import {
	Check,
	Column,
	CreateDateColumn,
	Entity,
	Index,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
} from "typeorm";
import type { Relation } from "typeorm";

import { Chat } from "./chat.entity.ts";
import { User } from "../../users/entities/user.entity.ts";

@Entity("messages")
@Index(["chatId", "createdAt"])
@Check("CHK_messages_content_not_blank", `"content" ~ '\\S'`)
export class Message {
	@PrimaryGeneratedColumn("uuid")
	id!: string;

	@Column({ type: "uuid" })
	chatId!: string;

	@ManyToOne(() => Chat, (chat) => chat.messages, {
		onDelete: "CASCADE",
		nullable: false,
	})
	@JoinColumn({ name: "chatId" })
	chat!: Relation<Chat>;

	@Column({ type: "uuid", nullable: true })
	senderId!: string | null;

	@ManyToOne(() => User, { onDelete: "SET NULL", nullable: true })
	@JoinColumn({ name: "senderId" })
	sender!: Relation<User | null>;

	@Column({ type: "varchar", length: 2000 })
	content!: string;

	@CreateDateColumn({ type: "timestamptz" })
	createdAt!: Date;
}
