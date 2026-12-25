export type Weekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export type ClassEntry = {
  id: string;
  subject: string;
  weekday: Weekday;
  startTime: string;
  endTime: string;
  room: string;
  teacher: string;
  reminderMinutesBefore: number;
};

export type ClassCandidate = Omit<ClassEntry, 'id' | 'room' | 'teacher' | 'reminderMinutesBefore'> & {
  sourceLine: string;
  needsReview: boolean;
};

const WEEKDAYS: Weekday[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_PATTERN = /\b(mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/i;
const TIME_PATTERN = /\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/g;

function normalizeDay(value: string): Weekday | null {
  const key = value.toLowerCase().slice(0, 3);
  return WEEKDAYS.find((day) => day.slice(0, 3).toLowerCase() === key) ?? null;
}

function normalizeTime(value: string): string {
  const [hour, minute] = value.replace('.', ':').split(':');
  return `${hour.padStart(2, '0')}:${minute}`;
}

export function parseTimetableText(text: string): ClassCandidate[] {
  const candidates: ClassCandidate[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+/g, ' ').trim();
    if (!line) continue;
    const dayMatch = DAY_PATTERN.exec(line);
    const times = [...line.matchAll(TIME_PATTERN)].map((match) => normalizeTime(`${match[1]}:${match[2]}`));
    if (!dayMatch || times.length === 0) continue;

    const weekday = normalizeDay(dayMatch[1]);
    if (!weekday) continue;

    let subject = line
      .replace(dayMatch[0], ' ')
      .replace(TIME_PATTERN, ' ')
      .replace(/\b(am|pm|to|until|-|–|—)\b/gi, ' ')
      .replace(/[|,:;]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    subject = subject.replace(/^[-–—\s]+|[-–—\s]+$/g, '');
    if (!subject) continue;

    const startTime = times[0];
    const endTime = times[1] ?? '';
    const validRange = !endTime || endTime > startTime;
    candidates.push({
      subject,
      weekday,
      startTime,
      endTime,
      sourceLine: line,
      needsReview: !validRange || !endTime || subject.length < 2
    });
  }

  return candidates.sort((a, b) =>
    WEEKDAYS.indexOf(a.weekday) - WEEKDAYS.indexOf(b.weekday) ||
    a.startTime.localeCompare(b.startTime)
  );
}

export function validateClassEntry(entry: Omit<ClassEntry, 'id'>): string[] {
  const errors: string[] = [];
  if (!entry.subject.trim()) errors.push('Subject is required');
  if (!WEEKDAYS.includes(entry.weekday)) errors.push('Choose a valid weekday');
  if (!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(entry.startTime)) errors.push('Enter a valid start time');
  if (!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(entry.endTime)) errors.push('Enter a valid end time');
  if (entry.startTime >= entry.endTime) errors.push('End time must be after start time');
  if (!Number.isInteger(entry.reminderMinutesBefore) || entry.reminderMinutesBefore < 0 || entry.reminderMinutesBefore > 10080) errors.push('Reminder must be between 0 and 10080 minutes');
  return errors;
}
