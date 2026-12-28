-- The giveaway picker. One row per draw: the entry list's fingerprint (SHA-256) and size, the
-- server's seed, the rules' numbers, the prize and (set once) the winners and backups. The
-- entry list itself is never sent to the server, so it is never stored. Winners' handles are
-- stored because the vendor announces them publicly anyway. Server only (service role).
-- Rows go 90 days after they were made, via the daily cleanup cron.

create table giveaways (
  id             text primary key check (id ~ '^[A-Za-z0-9_-]{10}$'),   -- short random id for /g/[id]
  list_hash      text not null check (list_hash ~ '^[0-9a-f]{64}$'),
  entry_count    integer not null check (entry_count between 1 and 1000000),
  winners_count  integer not null check (winners_count between 1 and 20),
  backups_count  integer not null check (backups_count between 0 and 5),
  prize          text check (char_length(prize) <= 80),
  platform       text check (platform in ('instagram', 'social', 'list')),
  -- how the organiser added the entries (shown on the result page); only the label and, for
  -- screenshots, how many: never the images or the names read from them
  entry_source   text check (entry_source in ('paste', 'file', 'typed', 'screenshots')),
  screenshot_count integer check (screenshot_count between 1 and 1000),
  seed           text not null check (seed ~ '^[0-9a-f]{64}$'),
  winners        jsonb,                      -- set once (the API refuses a second call)
  backups        jsonb,                      -- set once, with the winners
  created_at     timestamptz not null default now(),
  check ((winners is null) = (backups is null))
);
create index giveaways_list_hash_idx on giveaways (list_hash);   -- "this list has been drawn N times"
create index giveaways_created_at_idx on giveaways (created_at); -- the 90-day cleanup
alter table giveaways enable row level security;
revoke all on giveaways from anon, authenticated;   -- server (service role) only

-- Giveaway payments go in the existing payments table: kind 'giveaway', tier 'gw-<maxEntries>'
-- (from GIVEAWAY_TIERS in lib/pricing.ts), max_people = the tier's maxEntries.
alter table payments drop constraint if exists payments_kind_check;
alter table payments add constraint payments_kind_check check (kind in ('draw', 'upgrade', 'pass', 'giveaway'));
alter table payments drop constraint if exists payments_tier_check;
alter table payments add constraint payments_tier_check check (tier in ('mid', 'big') or tier ~ '^gw-[0-9]+$');
alter table payments drop constraint if exists payments_max_people_check;
alter table payments add constraint payments_max_people_check check (
  (kind = 'giveaway' and max_people between 1 and 1000000) or (kind <> 'giveaway' and max_people between 16 and 500)
);
