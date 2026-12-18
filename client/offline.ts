import {api} from './core'
import type {Submission,State} from '../shared/model'
export const sendRun=(b:Submission,s:State)=>api('finish',b)
export async function forget(){localStorage.removeItem("reminded")}
