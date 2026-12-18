import {languages,catalog} from '../content/courses.ts'
import {tx,type Q} from './db.ts'
import type {lessonSchema} from '../shared/model.ts'
import type {z} from 'zod'
export async function saveLesson(q:Q,id:string,unit:string,position:number,l:z.infer<typeof lessonSchema>){
 const {questions,title,...body}=l
 await q('insert into lessons values($1,$2,$3,$4,$5) on conflict(id) do update set title=excluded.title,body=excluded.body',[id,unit,title,position,JSON.stringify(body)])
 await q('delete from exercises where lesson=$1',[id])
 await q('insert into exercises select $1::text||\'-\'||n,$1,n::int,d from jsonb_array_elements($2::jsonb) with ordinality as x(d,n)',[id,JSON.stringify(questions)])
}
export async function seed(){
 await tx(async q=>{
 if((await q("select 1 from settings where key='seed1'")).length)return
 for(const l of languages)await q('insert into languages(code,name,locale,flag) values($1,$2,$3,$4) on conflict do nothing',l)
 for(const c of catalog){
 await q("insert into courses(id,source,target,title,sample,preview) values($1,'en',$1,$2,$3,true)",[c.id,c.title,c.id!=='es'])
 for(const level of ['A1','A2','B1','B2','C1','C2'])await q('insert into levels values($1,$2,$3)',[c.id+level,c.id,level])
 for(const [i,unit] of c.units.entries()){
 const section=c.id+'s'+Math.floor(i/4),uid=c.id+'u'+(i+1)
 await q('insert into sections values($1,$2,$3,$4) on conflict do nothing',[section,c.id+'A1',['Basics','Daily life','Out in the world'][Math.floor(i/4)],Math.floor(i/4)+1])
 await q('insert into units values($1,$2,$3,$4,$5)',[uid,section,unit.title,i+1,i>0&&c.id!=='es'])
 for(const [p,l] of unit.lessons.entries())await saveLesson(q,uid+'l'+(p+1),uid,p+1,l)}
 }
 await q("insert into settings values('seed1','true')")
 })}
