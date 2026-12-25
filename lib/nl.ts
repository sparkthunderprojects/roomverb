/** Turns a sentence such as "double room in Leeds under £600 with bills" into search filters. Runs in the browser. */
import { UNIVERSITIES } from '@/lib/rooms';

export function parseSentence(text: string): { params: Record<string, string>; chips: string[] } | null {
  let t = ` ${text.toLowerCase().replace(/[’']/g, '').replace(/,/g, ' ')} `;
  const params: Record<string, string> = {};
  const chips: string[] = [];
  const take = (re: RegExp, key: string, value: string, chip: string) => {
    if (!re.test(t)) return false;
    t = t.replace(re, ' ');
    params[key] = value;
    chips.push(chip);
    return true;
  };
  const weekly = /\b(a week|per week|weekly|pw)\b/.test(t);
  const money = (re: RegExp, key: 'min' | 'max', label: string) => {
    const m = t.match(re);
    if (!m) return;
    t = t.replace(m[0], ' ');
    params[key] = m[1];
    chips.push(`${label} £${m[1]}`);
  };
  money(/\b(?:under|below|max|up to|less than|no more than)\s*£?\s*(\d{2,5})\b/, 'max', 'up to');
  money(/\b(?:over|above|min|at least|more than|from)\s*£\s*(\d{2,5})\b/, 'min', 'from');
  if (weekly && (params.max || params.min)) { params.per = 'pw'; chips.push('per week'); }
  t = t.replace(/\b(a week|per week|weekly|pw|a month|per month|monthly|pcm)\b/g, ' ');
  const within = t.match(/\bwithin\s+(\d{1,2})\s*miles?\s*(?:of)?\b/);
  if (within) { params.radius = within[1]; chips.push(`within ${within[1]} miles`); t = t.replace(within[0], ' near '); }

  for (const [name] of [...UNIVERSITIES].sort((a, b) => b[0].length - a[0].length)) {
    const n = name.toLowerCase().replace(/[’']/g, '');
    if (take(new RegExp(`\\b(?:near\\s+)?(?:${n}\\s+uni(?:versity)?|uni(?:versity)? of ${n})\\b`), 'uni', name, `near ${name} university`)) break;
  }
  take(/\b(en[- ]?suite)( room)?\b/, 'type', 'ensuite', 'en-suite room') || take(/\bdouble( room)?\b/, 'type', 'double', 'double room') ||
    take(/\bsingle( room)?\b/, 'type', 'single', 'single room') || take(/\bstudio( flat)?\b/, 'type', 'studio', 'studio');
  take(/\bunfurnished\b/, 'furnished', 'no', 'unfurnished') || take(/\bfurnished\b/, 'furnished', 'yes', 'furnished');
  take(/\b(all )?(bills|utilities)( are)?( all)?( included| inc)?\b/, 'bills', '1', 'bills included');
  take(/\b(pet[- ]friendly|pets?|dog|cat)( ok| allowed| considered| welcome)?\b/, 'pets', '1', 'pets considered');
  take(/\b(for )?(a )?couples?( welcome| ok)?\b/, 'couples', '1', 'couples welcome');
  take(/\bparking\b/, 'parking', '1', 'parking');
  take(/\b(garden|terrace)\b/, 'garden', '1', 'garden');
  take(/\b(short[- ]term|short let)\b/, 'short', '1', 'short term');
  take(/\b(wheelchair|disabled)( access(ible)?)?\b/, 'access', '1', 'disabled access');
  take(/\b(all[- ]female|female only|women only|girls only)\b/, 'house', 'female', 'all women home');
  take(/\b(all[- ]male|male only|men only|boys only)\b/, 'house', 'male', 'all men home');
  take(/\bstudents?\b/, 'job', 'student', 'you are a student') || take(/\bprofessionals?\b/, 'job', 'professional', 'you are a professional');
  take(/\b(no|without) (letting )?agents?\b/, 'by', 'private', 'no agents');
  take(/\b(with )?(photos|pictures)\b/, 'photos', '1', 'with photos');

  // nothing we recognise: treat the whole thing as a place
  if (!chips.length) return null;
  const rest = t.replace(/\b(i|am|im|looking|for|want|need|find|me|a|an|the|room|rooms|to|rent|flat|house|share|flatshare|in|near|around|at|with|and|of|that|has|have|some|please|allowed|ok|included)\b/g, ' ')
    .replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  if (rest && !params.uni) params.q = rest.replace(/\b\w/g, (c) => c.toUpperCase());
  return { params, chips };
}
