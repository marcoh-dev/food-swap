import type { ServerToClientEvents } from "@food-swap/shared/types";
import { io, type Socket } from "socket.io-client";

import { env } from "@/env";

export const socket: Socket<ServerToClientEvents> = io(env.NEXT_PUBLIC_FOODSWAP_API_URL, {
	autoConnect: false,
});
