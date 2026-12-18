import {useApp} from './core'
import {Account} from './Account'
import {Study} from './Study'
export function More(){
 const {page}=useApp()
 if(['library','flashcards','practice','progress','achievements','league','placement','courses','mistakes'].includes(page))return <Study/>
 if(page==='plans')return <Plans/>;return <Account/>
}

import {Plans} from './Plans'
