import type {Express} from 'express'
import type {Action} from './core.ts'
export const extra:Record<string,Action>={}
export function webhooks(app:Express){}
