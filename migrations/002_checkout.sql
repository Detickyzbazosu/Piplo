create table checkout(user_id uuid primary key references users on delete cascade, session text unique, expires timestamptz not null, url text not null);
