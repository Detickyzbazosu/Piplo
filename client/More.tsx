import {useApp} from './core'
import {Account} from './Account'
import {Study} from './Study'
export function More(){
 const {page}=useApp()
 if(['library','flashcards','practice','progress','achievements','league','placement','courses','mistakes'].includes(page))return <Study/>
 if(page==='plans')return <Plans/>;if(page==='tutor')return <Tutor/>;if(page==='admin')return <Admin/>;return <Account/>
}

import {Plans} from './Plans'

import {Tutor} from './Tutor'

import {Admin} from './Admin'
