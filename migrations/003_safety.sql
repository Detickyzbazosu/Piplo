create index pending_codes on codes(user_id,purpose);
create index expiring_sessions on sessions(expires);
create index billing_user on payments(user_id,created desc);
create index notice_user on notices(user_id,created desc);
create index enrollment_course on enrollments(course);
create index attempts_by_lesson_item on attempts(user_id,exercise);
create index active_subscriptions on subscriptions(expires) where status='active';
