import { checkpoint } from './learn.ts'
import { listen } from './audio.ts'
import type { Express } from 'express'
import type { Action } from './core.ts'
export const extra: Record<string, Action> = {
  billing,
  tutor,
  admin,
  begin,
  listen,
  checkpoint,
}
export function webhooks(app: Express) {
  registerStripe(app)
  oidc(app)
}

import { billing, registerStripe } from './billing.ts'

import { tutor } from './tutor.ts'

import { admin } from './admin.ts'

import { oidc, begin } from './oidc.ts'
