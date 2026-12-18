-- Existing runs and first-pass scores remain unchanged.
alter table runs add column duration_seconds int not null default 0;
alter table runs add column corrected int not null default 0;
alter table attempts add column answer text;
alter table attempts add column correction text;
alter table attempts add column retries int not null default 0;
create table lesson_drafts (
 user_id uuid references users on delete cascade,
 lesson text references lessons on delete cascade,
 payload jsonb not null,
 updated timestamptz not null default now(),
 primary key (user_id,lesson)
);
alter table lesson_drafts enable row level security;
create policy own on lesson_drafts to piplo_learner
 using (user_id=nullif(current_setting('app.uid',true),'')::uuid)
 with check (user_id=nullif(current_setting('app.uid',true),'')::uuid);
grant select,insert,update,delete on lesson_drafts to piplo_learner;
