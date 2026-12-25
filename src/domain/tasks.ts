export type TaskCategory = 'Personal' | 'Study' | 'Class' | 'Exam' | 'Health' | 'Work' | 'Other';

export type Task = {
  id: string;
  title: string;
  description: string;
  category: TaskCategory | string;
  date: string;
  time: string;
  completed: boolean;
  createdAt: string;
  reminderEnabled?: boolean;
  reminderMinutesBefore?: number;
  notificationId?: string | null;
  photoUri?: string | null;
  customCategory?: string | null;
};

export type TaskInput = Pick<Task, 'title' | 'description' | 'category' | 'date' | 'time'> & {
  customCategory?: string | null;
  reminderEnabled?: boolean;
  reminderMinutesBefore?: number;
  photoUri?: string | null;
};

export type ClassEntry = {
  id: string;
  weekday: number;
  subject: string;
  startTime: string;
  endTime: string;
  room: string;
  teacher: string;
  sourcePhotoUri?: string | null;
};

export type TimetableDraft = Omit<ClassEntry, 'id'>;

export const OTHER_CATEGORY = 'Other';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function validateTaskInput(input: TaskInput): string {
  const title = input.title.trim();
  if (!title) throw new Error('Task title is required');
  if (!isValidDateKey(input.date)) throw new Error('Enter a valid date');
  if (!isValidTime(input.time)) throw new Error('Enter a valid time');
  if (input.category === OTHER_CATEGORY && !(input.customCategory || '').trim()) {
    throw new Error('Enter a name for the Other category');
  }
  return title;
}

export function createTask(
  input: TaskInput,
  makeId: () => string = () => `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
): Task {
  const title = validateTaskInput(input);
  return {
    id: makeId(),
    title,
    description: input.description.trim(),
    category: input.category,
    customCategory: input.category === OTHER_CATEGORY ? (input.customCategory || '').trim() : null,
    date: input.date,
    time: input.time,
    completed: false,
    createdAt: new Date().toISOString(),
    reminderEnabled: input.reminderEnabled ?? false,
    reminderMinutesBefore: input.reminderMinutesBefore ?? 0,
    notificationId: null,
    photoUri: input.photoUri ?? null
  };
}

export function updateTask(task: Task, input: TaskInput): Task {
  const title = validateTaskInput(input);
  return {
    ...task,
    ...input,
    title,
    description: input.description.trim(),
    customCategory: input.category === OTHER_CATEGORY ? (input.customCategory || '').trim() : null,
    reminderEnabled: input.reminderEnabled ?? task.reminderEnabled ?? false,
    reminderMinutesBefore: input.reminderMinutesBefore ?? task.reminderMinutesBefore ?? 0,
    photoUri: input.photoUri ?? task.photoUri ?? null
  };
}

export function toggleTaskCompletion(task: Task): Task {
  return { ...task, completed: !task.completed };
}

export function sortTasksBySchedule(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
}

export function shiftDate(dateKey: string, days: number): string {
  if (!isValidDateKey(dateKey)) throw new Error('Invalid date');
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return getLocalDateKey(date);
}

export function getTaskReminderDate(task: Pick<Task, 'date' | 'time' | 'reminderMinutesBefore'>): Date {
  if (!isValidDateKey(task.date) || !isValidTime(task.time)) throw new Error('Invalid task schedule');
  const [year, month, day] = task.date.split('-').map(Number);
  const [hour, minute] = task.time.split(':').map(Number);
  const reminder = new Date(year, month - 1, day, hour, minute, 0, 0);
  reminder.setMinutes(reminder.getMinutes() - Math.max(0, task.reminderMinutesBefore ?? 0));
  return reminder;
}

export function getWeekdayName(weekday: number): string {
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) throw new Error('Weekday must be between 0 and 6');
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][weekday];
}

export function validateClassEntry(entry: TimetableDraft): TimetableDraft {
  const subject = entry.subject.trim();
  if (!subject) throw new Error('Subject is required');
  if (!Number.isInteger(entry.weekday) || entry.weekday < 0 || entry.weekday > 6) throw new Error('Choose a valid weekday');
  if (!isValidTime(entry.startTime) || !isValidTime(entry.endTime)) throw new Error('Enter valid class times');
  if (entry.endTime <= entry.startTime) throw new Error('Class end time must be after start time');
  return { ...entry, subject, room: entry.room.trim(), teacher: entry.teacher.trim() };
}

export function sortTimetable(entries: ClassEntry[]): ClassEntry[] {
  return [...entries].sort((a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime) || a.subject.localeCompare(b.subject));
}

export function parseTimetableLines(text: string, sourcePhotoUri: string | null = null): TimetableDraft[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const drafts: TimetableDraft[] = [];
  const dayMap: Record<string, number> = {
    sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2,
    wed: 3, wednesday: 3, thu: 4, thur: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6
  };
  for (const line of lines) {
    const match = line.match(/^(Sun(?:day)?|Mon(?:day)?|Tue(?:sday)?|Wed(?:nesday)?|Thu(?:rsday)?|Fri(?:day)?|Sat(?:urday)?)\s*[,|\t ]+([^,|\t]+)[,|\t ]+(\d{1,2}:\d{2})\s*(?:-|–|to)\s*(\d{1,2}:\d{2})(?:[,|\t ]+(.*))?$/i);
    if (!match) continue;
    const weekday = dayMap[match[1].toLowerCase()];
    const startTime = match[3].replace(/^([0-9]):/, '0$1:');
    const endTime = match[4].replace(/^([0-9]):/, '0$1:');
    try {
      const validated = validateClassEntry({
        weekday, subject: match[2], startTime, endTime,
        room: match[5] || '', teacher: '', sourcePhotoUri
      });
      drafts.push(validated);
    } catch {
      // Skip uncertain or invalid OCR lines for human review rather than guessing.
    }
  }
  return drafts;
}
