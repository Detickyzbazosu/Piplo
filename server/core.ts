import { z } from 'zod'
import type { Request, Response } from 'express'
import { production } from './db.ts'
export const origin =
  process.env.PUBLIC_ORIGIN || 'http://127.0.0.1:' + (process.env.PORT || 4180)
export function requireThat(
  value: unknown,
  message = 'Access denied',
  status = 403,
): asserts value {
  if (!value) throw Object.assign(Error(message), { status })
}
export type User = {
  id: string
  email: string | null
  verified: boolean
  role?: string
  token: string
}
export type Action = (
  body: any,
  u: User,
  req: Request,
  res: Response,
) => Promise<unknown>
export const code = z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/)
export const draft = production
  ? 'false'
  : "c.preview and c.status in ('draft','pending','approved')"
export const visible =
  "(c.status='published' or (" + draft + ')) and lang.active'
export const prefs = z
  .object({
    daily: z.number().int().min(10).max(200),
    goal: z.string().max(50),
    native: code,
    theme: z.enum(['light', 'dark']),
    big: z.boolean(),
    motion: z.boolean(),
    league: z.boolean(),
    avatar: z.number().int().min(0).max(5),
    remind: z.boolean(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    tz: z
      .string()
      .max(60)
      .refine((t) => {
        try {
          new Intl.DateTimeFormat('en', { timeZone: t })
          return true
        } catch {
          return false
        }
      }),
    language: z.enum(['en', 'sk']),
    updates: z.boolean(),
    mute: z.boolean(),
    autoplay: z.boolean(),
    slow: z.boolean(),
    voice: z.number().int().min(0).max(4),
  })
  .partial()
export const defaults = {
  daily: 30,
  goal: 'Everyday conversation',
  native: 'en',
  theme: 'light',
  big: false,
  motion: false,
  league: false,
  avatar: 0,
  remind: false,
  time: '17:00',
  tz: 'UTC',
  language: 'en',
  updates: true,
  mute: false,
  autoplay: false,
  slow: false,
  voice: 0,
}
