export type Room = {
  id: string; owner_id: string; status: 'draft' | 'live' | 'let' | 'removed';
  title: string; description: string;
  advertiser_type: 'live_in_landlord' | 'live_out_landlord' | 'flatmate' | 'agent';
  property_type: 'house' | 'flat' | 'studio' | 'other';
  room_type: 'single' | 'double' | 'ensuite' | 'studio';
  rent_pcm: number; deposit: number | null; bills_included: boolean;
  available_from: string; preferred_stay_months: number | null;
  town: string; outcode: string; latitude: number | null; longitude: number | null;
  rooms_in_home: number | null; people_in_home: number | null;
  furnished: boolean; parking: boolean; garden: boolean; broadband: boolean;
  couples_ok: boolean; smoking_ok: boolean; pets_considered: boolean; has_pets: boolean;
  preferred_occupation: 'any' | 'professional' | 'student';
  preferred_gender: 'any' | 'female' | 'male';
  cover_url: string | null; created_at: string;
  ref: number; rooms_available: number; max_stay_months: number | null;
  min_age: number | null; max_age: number | null;
  living_room: boolean; disabled_access: boolean; vegetarian_preferred: boolean; short_term: boolean;
  days_available: 'all' | 'weekdays' | 'weekends';
  household_gender: 'female' | 'male' | 'mixed' | null; household_occupation: 'professional' | 'student' | 'mixed' | null;
  household_min_age: number | null; household_max_age: number | null;
};

export type Wanted = {
  id: string; owner_id: string; status: 'draft' | 'live' | 'found' | 'removed';
  title: string; about: string; towns: string[]; budget_pcm: number; move_from: string;
  age: number | null; occupation: 'professional' | 'student' | 'other';
  couple: boolean; smoker: boolean; has_pets: boolean; created_at: string;
  gender: 'female' | 'male' | null; buddy_up: boolean;
};

export const ADVERTISER: Record<Room['advertiser_type'], string> = {
  live_in_landlord: 'Live-in landlord', live_out_landlord: 'Live-out landlord', flatmate: 'Current flatmate', agent: 'Letting agent',
};
export const ROOM_TYPE: Record<Room['room_type'], string> = { single: 'Single room', double: 'Double room', ensuite: 'En-suite room', studio: 'Studio' };
export const PROPERTY_TYPE: Record<Room['property_type'], string> = { house: 'House share', flat: 'Flat share', studio: 'Studio', other: 'Other' };

export const money = (n: number) => `£${n.toLocaleString('en-GB')}`;
export const weekly = (pcm: number) => Math.round((pcm * 12) / 52);
/** The usual cap on a tenancy deposit in England (five weeks' rent). */
export const fiveWeeks = (pcm: number) => Math.floor((pcm * 12 * 5) / 52);
export const shortDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const today = () => new Date().toISOString().slice(0, 10);
export const availability = (d: string) => (d <= today() ? 'Available now' : `Available ${shortDate(d)}`);
export const slugTown = (t: string) => t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const OUTCODE_RE = /^[A-Z]{1,2}[0-9][A-Z0-9]?$/;
export const POSTCODE_RE = /^([A-Z]{1,2}[0-9][A-Z0-9]?)\s*([0-9][A-Z]{2})$/;
export const titleCase = (t: string) => t.trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s-])\w/g, (c) => c.toUpperCase());
/** Only ever send people to a page on this site after logging in. */
export const safePath = (p: string | undefined) => (p && /^\/(?![/\\])[^\\\s]*$/.test(p) ? p : '/account');
/** Owner of the test adverts: they are kept out of search engines. Delete that account to remove them all. */
export const SAMPLE_OWNER = '00000000-0000-4000-a000-000000000001';
export const DAYS: Record<Room['days_available'], string> = { all: 'Seven days a week', weekdays: 'Monday to Friday only', weekends: 'Weekends only' };
export const HOUSEHOLD_GENDER = { female: 'All women', male: 'All men', mixed: 'Mixed' } as const;
export const HOUSEHOLD_JOB = { professional: 'Professionals', student: 'Students', mixed: 'Mixed' } as const;
export const ageRange = (min: number | null, max: number | null) => (min && max ? `${min} to ${max}` : min ? `${min} and over` : max ? `Up to ${max}` : null);
export const isNew = (createdAt: string) => Date.now() - new Date(createdAt).getTime() < 86_400_000;

/** Campus postcode districts, used as the centre of a "near my university" search. */
export const UNIVERSITIES: [string, string][] = [
  ['Aston', 'B4'], ['Bath', 'BA2'], ['Birmingham', 'B15'], ['Bristol', 'BS8'], ['Cambridge', 'CB2'], ['Cardiff', 'CF10'], ['Coventry', 'CV1'], ['Durham', 'DH1'],
  ['Edinburgh', 'EH8'], ['Exeter', 'EX4'], ['Glasgow', 'G12'], ['Imperial College London', 'SW7'], ['King’s College London', 'WC2R'], ['Leeds', 'LS2'],
  ['Leeds Beckett', 'LS1'], ['Leicester', 'LE1'], ['Liverpool', 'L7'], ['LSE', 'WC2A'], ['Manchester', 'M13'], ['Manchester Metropolitan', 'M15'], ['Newcastle', 'NE1'],
  ['Nottingham', 'NG7'], ['Nottingham Trent', 'NG1'], ['Oxford', 'OX1'], ['Queen Mary London', 'E1'], ['Queen’s Belfast', 'BT7'], ['Sheffield', 'S10'],
  ['Sheffield Hallam', 'S1'], ['Southampton', 'SO17'], ['Strathclyde', 'G1'], ['UCL', 'WC1E'], ['UWE Bristol', 'BS16'], ['Warwick', 'CV4'], ['York', 'YO10'],
];
