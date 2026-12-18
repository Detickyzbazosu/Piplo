import type {Express} from 'express'
import type {Action} from './core.ts'
export const extra:Record<string,Action>={billing,tutor}
export function webhooks(app:Express){registerStripe(app)}

import {billing,registerStripe} from './billing.ts'

import {tutor} from './tutor.ts'
