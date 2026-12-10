import chats from "./chats.json" with { type: "json" };
import common from "./common.json" with { type: "json" };
import listings from "./listings.json" with { type: "json" };

/** All German texts, one file per area; keys like `t("listings.status.reserved")`. */
export const de = { common, listings, chats };
