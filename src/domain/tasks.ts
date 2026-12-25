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
};

export type TaskInput = Pick<Task, 'title' | 'description' | 'category' | 'date' | 'time'>;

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
    createdAt: new Date().toISOString()
  };
}

export function updateTask(task: Task, input: TaskInput): Task {
  const title = input.title.trim();
  if (!title) throw new Error('Task title is required');
  if (!isValidDateKey(input.date)) throw new Error('Enter a valid date in YYYY-MM-DD format');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) throw new Error('Enter a valid time in HH:MM format');
  return { ...task, ...input, title, description: input.description.trim() };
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
