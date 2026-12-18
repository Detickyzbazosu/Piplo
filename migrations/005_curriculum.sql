-- Keep identifiers and attempts stable for existing learners.
alter table units add column objective text not null default '';
alter table lessons add column paid_override boolean;
alter table courses add column accent text;
alter table courses add column syllabus text;
create table unit_reviews(
 unit text primary key references units on delete cascade,
 editor uuid references users on delete set null,
 reviewer uuid references users on delete set null,
 verdict text not null default 'draft' check (verdict in ('draft','approved','changes')),
 feedback text not null default '',
 updated timestamptz not null default now(),
 check (verdict<>'approved' or reviewer is distinct from editor)
);
create table voice_assets(
 fingerprint text primary key,locale text not null,voice text not null,engine text not null,
 chars integer not null check(chars>0),estimated_micros bigint not null check(estimated_micros>=0),
 state text not null check(state in ('rendering','ready','failed')),
 object_key text not null,bytes integer,created timestamptz not null default now()
);
create index voice_costs on voice_assets(created,engine);
create table lesson_audio(lesson text references lessons on delete cascade,
 fingerprint text references voice_assets on delete cascade, phrase text not null,slot int not null check(slot between 0 and 3),
 primary key(lesson,phrase,slot));
create index audio_refs on lesson_audio(fingerprint);
insert into settings values('audio','{"dailyCharacters":12000,"dailyMicros":0}');
grant select on lesson_audio,voice_assets to piplo_learner;
update plans set features='["All available A1 lessons","Selected A2–B2 previews","Flashcards and daily goals","Occasional test ads"]' where id='free' and features->>0='Free courses and introductory units';
