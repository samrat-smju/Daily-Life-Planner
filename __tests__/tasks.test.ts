import { createTask, getLocalDateKey, toggleTaskCompletion, type TaskInput } from '../src/domain/tasks';

const validInput: TaskInput = {
  title: 'Read lecture notes',
  description: 'Chapter 2',
  category: 'Study',
  date: '2026-12-25',
  time: '18:30'
};

describe('task domain', () => {
  it('trims task titles and creates a pending task', () => {
    const task = createTask({ ...validInput, title: '  Read notes  ' }, () => 'task-1');
    expect(task.title).toBe('Read notes');
    expect(task.completed).toBe(false);
    expect(task.id).toBe('task-1');
  });

  it('rejects an empty title', () => {
    expect(() => createTask({ ...validInput, title: '   ' })).toThrow('Task title is required');
  });

  it('formats the calendar date using local date parts', () => {
    const localMorning = new Date(2026, 11, 25, 0, 15, 0);
    expect(getLocalDateKey(localMorning)).toBe('2026-12-25');
  });

  it('toggles completion without mutating the original task', () => {
    const task = createTask(validInput, () => 'task-2');
    const completed = toggleTaskCompletion(task);
    expect(completed.completed).toBe(true);
    expect(task.completed).toBe(false);
  });
});