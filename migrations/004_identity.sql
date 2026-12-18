create table identities(provider text not null,subject text not null,user_id uuid not null references users on delete cascade,primary key(provider,subject),unique(user_id,provider));
alter table identities enable row level security;
create policy own on identities to piplo_learner using(user_id=nullif(current_setting('app.uid',true),'')::uuid);
grant select on identities to piplo_learner;
