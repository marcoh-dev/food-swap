import { JwtService } from "@nestjs/jwt";
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { instanceToPlain } from "class-transformer";
import { Server, Socket } from "socket.io";

import { MessageResponseDto } from "./dtos/messageResponse.dto.ts";
import type { Payload } from "../auth/login.types.ts";

@WebSocketGateway({
	cors: {
		origin: "*",
	},
})
export class ChatsGateway implements OnGatewayConnection {
	@WebSocketServer()
	server!: Server;

	constructor(private readonly jwtService: JwtService) {}

	async handleConnection(client: Socket) {
		const userId = await this.getUserId(client);

		if (!userId) {
			client.disconnect();
			return;
		}

		await client.join(this.userRoom(userId));
	}

	/**
	 * Creates a ticket for connecting to the chat socket. The browser only gets this ticket,
	 * never the login token, and it's only valid for a minute.
	 */
	createTicket(userId: string) {
		const payload: Payload = { sub: userId, purpose: "socket" };
		return this.jwtService.sign(payload, { expiresIn: "60s" });
	}

	/** Ends the user's open chat connections, e.g. after logging out everywhere. */
	disconnectUser(userId: string) {
		this.server.in(this.userRoom(userId)).disconnectSockets();
	}

	notifyNewMessage(participantIds: Array<string | null>, message: MessageResponseDto) {
		const rooms = participantIds
			.filter((id): id is string => id !== null)
			.map((id) => this.userRoom(id));

		this.server.to(rooms).emit("newMessage", instanceToPlain(message));
	}

	notifyChatRead(userId: string, chatId: string) {
		this.server.to(this.userRoom(userId)).emit("chatRead", { chatId });
	}

	notifyChatRemoved(userId: string, chatId: string) {
		this.server.to(this.userRoom(userId)).emit("chatRemoved", { chatId });
	}

	/** Tells the user's own devices that a listing was added to their Favoriten or removed. */
	notifyFavoriteChanged(userId: string, listingId: string, isFavorite: boolean) {
		this.server.to(this.userRoom(userId)).emit("favoriteChanged", { listingId, isFavorite });
	}

	/** Tells everyone connected how many users saved a listing, but not who. */
	notifyFavoriteCountChanged(listingId: string, favoriteCount: number) {
		this.server.emit("favoriteCountChanged", { listingId, favoriteCount });
	}

	private userRoom(userId: string) {
		return `user:${userId}`;
	}

	private async getUserId(client: Socket): Promise<string | null> {
		try {
			const ticket: unknown = client.handshake.auth.ticket;
			if (typeof ticket !== "string") return null;

			const payload = await this.jwtService.verifyAsync<Payload>(ticket);
			return payload.purpose === "socket" ? payload.sub : null;
		} catch {
			return null;
		}
	}
}
