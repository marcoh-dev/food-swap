import about from "./about.json" with { type: "json" };
import auth from "./auth.json" with { type: "json" };
import chats from "./chats.json" with { type: "json" };
import common from "./common.json" with { type: "json" };
import listings from "./listings.json" with { type: "json" };
import nav from "./nav.json" with { type: "json" };
import places from "./places.json" with { type: "json" };
import profile from "./profile.json" with { type: "json" };
import toasts from "./toasts.json" with { type: "json" };

/** All German texts, one file per area; keys like `t("listings.status.reserved")`. */
export const de = { common, nav, auth, profile, places, listings, chats, toasts, about };
