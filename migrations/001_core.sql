create table users(
 id uuid primary key default gen_random_uuid(), email text unique, password text, verified boolean not null default false,
 disabled boolean not null default false, created timestamptz not null default now(), check ((email is null)=(password is null)));
create table sessions(token text primary key,user_id uuid not null references users on delete cascade,expires timestamptz not null);
create index sessions_owner on sessions(user_id);
create table codes(token text primary key,user_id uuid not null references users on delete cascade,purpose text not null,expires timestamptz not null);
create table staff(user_id uuid primary key references users on delete cascade,role text not null check(role in ('admin','editor','teacher','reviewer','support')));
create table languages(code text primary key,name text not null,locale text not null,flag text not null,active boolean default true);
create table courses(id text primary key, source text not null references languages, target text not null references languages,
 title text not null, status text not null default 'draft' check(status in ('draft','pending','approved','published','rejected')),
 sample boolean default false,preview boolean default false,editor uuid references users on delete set null,version int default 1,unique(source,target));
create table levels(id text primary key,course text references courses on delete cascade,cefr text check(cefr in ('A1','A2','B1','B2','C1','C2')),unique(course,cefr));
create table sections(id text primary key,level text references levels on delete cascade,title text not null,position int not null,unique(level,position));
create table units(id text primary key,section text references sections on delete cascade,title text not null,position int not null,paid boolean not null,unique(section,position));
create table lessons(id text primary key,unit text references units on delete cascade,title text not null,position int not null,body jsonb not null,unique(unit,position));
create table exercises(id text primary key,lesson text references lessons on delete cascade,position int not null,data jsonb not null,unique(lesson,position));
create view accepted_answers as select id exercise,jsonb_array_elements_text(data->'accept') answer from exercises;
create view vocabulary as select id lesson,jsonb_array_elements(body->'words') entry from lessons;
create view grammar_topics as select id lesson,body->>'note' explanation from lessons;
create table assets(id uuid primary key default gen_random_uuid(),exercise text references exercises on delete cascade,locale text,kind text,object_key text);
create table profiles(user_id uuid primary key references users on delete cascade,name text default 'Learner',course text references courses, prefs jsonb not null default '{}');
create table enrollments(user_id uuid references users on delete cascade,course text references courses,started timestamptz default now(),placement int,primary key(user_id,course));
create table runs(user_id uuid references users on delete cascade,id uuid,lesson text not null references lessons,score int not null,total int not null,xp int not null check(xp>=0),kind text not null,created timestamptz default now(),primary key(user_id,id));
create index run_history on runs(user_id,created desc);
create index run_lesson on runs(user_id,lesson);
create table attempts(user_id uuid,run uuid,exercise text not null,correct boolean not null,seconds int not null,foreign key (user_id,run) references runs on delete cascade,primary key(user_id,run,exercise));
create table mastery(user_id uuid references users on delete cascade,exercise text,level int not null,due timestamptz not null,misses int not null,primary key(user_id,exercise));
create index next_due on mastery(user_id,due);
create table plans(id text primary key check(id in ('free','plus','premium')),name text not null,monthly int not null,annual int not null,currency text not null,features jsonb not null,available boolean default true,quota int not null,discount int default 0);
create table subscriptions(user_id uuid primary key references users on delete cascade,plan text not null references plans,provider text not null,external_id text unique,period text,expires timestamptz not null,renew boolean not null,status text not null);
create view entitlements as select user_id,plan,expires from subscriptions where status='active' and expires>now();
create table payments(id text primary key,user_id uuid references users on delete cascade,kind text not null,details jsonb,created timestamptz default now());
create table usage(user_id uuid references users on delete cascade,day date,calls int not null default 0,tokens int default 0,primary key(user_id,day));
create table notices(id uuid primary key default gen_random_uuid(),user_id uuid references users on delete cascade,message text,created timestamptz default now());
create table reports(id uuid primary key default gen_random_uuid(),user_id uuid references users on delete cascade,message text,closed boolean default false,created timestamptz default now());
create table settings(key text primary key,value jsonb not null);
create table audit(id bigint generated always as identity primary key,actor uuid references users on delete set null,action text not null,subject text,created timestamptz default now());
create table errors(id uuid primary key default gen_random_uuid(),path text,kind text,created timestamptz default now());
insert into settings values('platform','{"ads":true,"frequency":2,"tutor":true,"announcement":""}');
insert into plans(id,name,monthly,annual,currency,features,quota) values
('free','Free',0,0,'EUR','["Free courses and introductory units","Daily goals and flashcards","Occasional test ads"]',2),
('plus','Plus',699,5999,'EUR','["All available units","Offline lessons and mistake review","No ads"]',10),
('premium','Premium',1299,9999,'EUR','["Everything in Plus","AI conversations when connected","Writing feedback when connected"]',50);
do $$ declare t text; begin
 if not exists(select from pg_roles where rolname='piplo_learner') then create role piplo_learner nologin; end if;
 execute format('grant piplo_learner to %I',current_user);
 foreach t in array array['profiles','enrollments','runs','attempts','mastery','subscriptions','payments','usage','notices','reports'] loop
 execute format('alter table %I enable row level security',t);
 execute format('create policy own on %I to piplo_learner using(user_id=nullif(current_setting(''app.uid'',true),'''')::uuid) with check(user_id=nullif(current_setting(''app.uid'',true),'''')::uuid)',t);
 end loop;
end $$;
grant usage on schema public to piplo_learner;
grant select on courses,languages,levels,sections,units,lessons,exercises,plans,settings,subscriptions,payments,usage to piplo_learner;
grant select,insert,update on profiles,enrollments,runs,attempts,mastery,notices,reports to piplo_learner;
revoke all on all tables in schema public from public;
