-- The organiser dashboard: which Secret Santa links have been opened, and who has said
-- "I've got my gift". No names, matches, tokens or links are stored: a link is only its
-- position (0..n-1) in the organiser's own list, which never leaves their device. The
-- organiser's key is stored only as its SHA-256 hash. Server only (service role).
-- Rows go 60 days after the gift day (delete_after), via the daily cleanup cron.

create table draws (
  draw_id             text primary key check (draw_id ~ '^[A-Za-z0-9_-]{16}$'),
  organiser_key_hash  text not null check (organiser_key_hash ~ '^[0-9a-f]{64}$'), -- sha256 of the key; the key itself is never stored
  people              integer not null check (people between 3 and 500),
  created_at          timestamptz not null default now(),
  delete_after        timestamptz not null
);
create index draws_delete_after_idx on draws (delete_after);
alter table draws enable row level security;
revoke all on draws from anon, authenticated;   -- server (service role) only

create table draw_status (
  draw_id        text not null references draws (draw_id) on delete cascade,
  link_index     integer not null check (link_index between 0 and 499),
  opened_at      timestamptz,
  gift_ready_at  timestamptz,
  primary key (draw_id, link_index)
);
alter table draw_status enable row level security;
revoke all on draw_status from anon, authenticated;
