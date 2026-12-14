import { createServerI18next } from "next-i18next/server";

import { i18nConfig } from "@/lib/i18n.config";

/** `const { t } = await getT()` in server components; client components use `useT()`. */
export const { getT } = createServerI18next(i18nConfig);
