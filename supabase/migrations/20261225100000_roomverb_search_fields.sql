-- Extra advert details used by search. All optional or defaulted, so existing adverts and code keep working.
alter table roomverb.rooms
  add column ref bigint generated always as identity (start with 100001),
  add column rooms_available integer not null default 1 check (rooms_available between 1 and 20),
  add column max_stay_months integer check (max_stay_months between 1 and 36),
  add column min_age integer check (min_age between 18 and 99),
  add column max_age integer check (max_age between 18 and 99),
  add column living_room boolean not null default false,
  add column disabled_access boolean not null default false,
  add column vegetarian_preferred boolean not null default false,
  add column short_term boolean not null default false,
  add column days_available text not null default 'all' check (days_available in ('all','weekdays','weekends')),
  add column household_gender text check (household_gender in ('female','male','mixed')),
  add column household_occupation text check (household_occupation in ('professional','student','mixed')),
  add column household_min_age integer check (household_min_age between 18 and 99),
  add column household_max_age integer check (household_max_age between 18 and 99),
  add constraint age_range_order check (min_age is null or max_age is null or min_age <= max_age),
  add constraint household_age_order check (household_min_age is null or household_max_age is null or household_min_age <= household_max_age);
create unique index rooms_ref_idx on roomverb.rooms (ref);

alter table roomverb.wanted
  add column gender text check (gender in ('female','male')),
  add column buddy_up boolean not null default false;
