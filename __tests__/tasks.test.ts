import {
  createTask,
  getLocalDateKey,
  getReminderDate,
  isValidDateKey,
  shiftDate,
  sortTasksBySchedule,
  toggleTaskCompletion,
  updateTask,
  type TaskInput
} from '../src/domain/tasks';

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

  it('rejects impossible dates and invalid times', () => {
    expect(isValidDateKey('2026-02-30')).toBe(false);
    expect(() => createTask({ ...validInput, date: '2026-02-30' })).toThrow('Enter a valid date');
    expect(() => createTask({ ...validInput, time: '25:90' })).toThrow('Enter a valid time');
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

  it('edits task details while preserving its identity and completion state', () => {
    const task = toggleTaskCompletion(createTask(validInput, () => 'task-3'));
    const updated = updateTask(task, { ...validInput, title: 'Updated lecture', date: '2026-12-26' });
    expect(updated.id).toBe('task-3');
    expect(updated.completed).toBe(true);
    expect(updated.title).toBe('Updated lecture');
    expect(updated.date).toBe('2026-12-26');
  });

  it('sorts tasks by their scheduled local date and time', () => {
    const later = createTask({ ...validInput, title: 'Later', time: '19:30' }, () => 'later');
    const earlier = createTask({ ...validInput, title: 'Earlier', time: '08:00' }, () => 'earlier');
    expect(sortTasksBySchedule([later, earlier]).map((task) => task.id)).toEqual(['earlier', 'later']);
  });

  it('calculates reminder time before an activity and skips past reminders', () => {
    const task = { date: '2026-12-26', time: '10:30', reminderEnabled: true };
    const now = new Date(2026, 11, 26, 9, 0);
    expect(getReminderDate(task, 15, now)).toEqual(new Date(2026, 11, 26, 10, 15));
    expect(getReminderDate(task, 15, new Date(2026, 11, 26, 10, 20))).toBeNull();
    expect(getReminderDate({ ...task, reminderEnabled: false }, 15, now)).toBeNull();
  });

  it('moves dates across month and year boundaries', () => {
    expect(shiftDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDate('2027-01-01', -1)).toBe('2026-12-31');
  });
});
