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
};

export type TaskInput = Pick<Task, 'title' | 'description' | 'category' | 'date' | 'time'> & Pick<Task, 'reminderEnabled' | 'reminderMinutesBefore' | 'photoUri'>;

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

export function createTask(
  input: TaskInput,
  makeId: () => string = () => `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
): Task {
  const title = input.title.trim();
  if (!title) throw new Error('Task title is required');
  if (!isValidDateKey(input.date)) throw new Error('Enter a valid date in YYYY-MM-DD format');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) throw new Error('Enter a valid time in HH:MM format');

  return {
    id: makeId(),
    title,
    description: input.description.trim(),
    category: input.category,
    date: input.date,
    time: input.time,
    completed: false,
    reminderEnabled: input.reminderEnabled ?? false,
    reminderMinutesBefore: input.reminderMinutesBefore ?? 10,
    notificationId: null,
    photoUri: input.photoUri ?? null,
    createdAt: new Date().toISOString()
  };
}

export function updateTask(task: Task, input: TaskInput): Task {
  const title = input.title.trim();
  if (!title) throw new Error('Task title is required');
  if (!isValidDateKey(input.date)) throw new Error('Enter a valid date in YYYY-MM-DD format');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) throw new Error('Enter a valid time in HH:MM format');
  return { ...task, ...input, title, description: input.description.trim(), reminderEnabled: input.reminderEnabled ?? task.reminderEnabled ?? false, reminderMinutesBefore: input.reminderMinutesBefore ?? task.reminderMinutesBefore ?? 10, photoUri: input.photoUri ?? task.photoUri ?? null };
}

export function toggleTaskCompletion(task: Task): Task {
  return { ...task, completed: !task.completed };
}

export function sortTasksBySchedule(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const left = `${a.date}T${a.time}`;
    const right = `${b.date}T${b.time}`;
    return left.localeCompare(right);
  });
}

export function shiftDate(dateKey: string, days: number): string {
  if (!isValidDateKey(dateKey)) throw new Error('Invalid date');
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return getLocalDateKey(date);
}


/** Returns the local notification date for a task, or null when disabled/past/invalid. */
export function getReminderDate(task: Pick<Task, 'date' | 'time' | 'reminderEnabled'>, minutesBefore = 10, now = new Date()): Date | null {
  if (!task.reminderEnabled || !isValidDateKey(task.date) || !/^([01]\\d|2[0-3]):[0-5]\\d$/.test(task.time)) return null;
  if (!Number.isInteger(minutesBefore) || minutesBefore < 0 || minutesBefore > 10080) return null;
  const [year, month, day] = task.date.split('-').map(Number);
  const [hour, minute] = task.time.split(':').map(Number);
  const scheduled = new Date(year, month - 1, day, hour, minute, 0, 0);
  const reminder = new Date(scheduled.getTime() - minutesBefore * 60_000);
  return reminder.getTime() > now.getTime() ? reminder : null;
}
