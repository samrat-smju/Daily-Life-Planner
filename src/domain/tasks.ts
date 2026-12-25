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

export function createTask(input: TaskInput, makeId: () => string = () => `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`): Task {
  const title = input.title.trim();
  if (!title) throw new Error('Task title is required');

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

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toggleTaskCompletion(task: Task): Task {
  return { ...task, completed: !task.completed };
}

export function sortTasksBySchedule(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const left = new Date(`${a.date}T${a.time || '00:00'}:00`).getTime();
    const right = new Date(`${b.date}T${b.time || '00:00'}:00`).getTime();
    return left - right;
  });
}