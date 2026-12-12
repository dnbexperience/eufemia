import { config } from 'zod/mini'
import { globalConfig } from 'zod/v4/core'
import { en } from 'zod/locales'

/**
 * Zod Mini has no default error messages. Register English the same way
 * classic Zod does when a schema is created, so the messages stay the same,
 * and a locale set with `z.config()` still takes precedence.
 */
export function ensureZodLocale() {
  if (!globalConfig.localeError) {
    config(en())
  }
}
