import { parseTimetableText, validateClassEntry } from '../src/domain/timetable';

describe('timetable parser', () => {
  it('extracts and sorts weekday classes from OCR lines', () => {
    const rows = parseTimetableText('Tuesday 10:00 - 11:30 Data Structures\nMon 09:00-10:00 Programming');
    expect(rows.map((row) => [row.weekday, row.subject, row.startTime, row.endTime])).toEqual([
      ['Monday', 'Programming', '09:00', '10:00'],
      ['Tuesday', 'Data Structures', '10:00', '11:30']
    ]);
  });

  it('flags incomplete rows for human review', () => {
    const rows = parseTimetableText('Friday 13:00 Physics');
    expect(rows).toHaveLength(1);
    expect(rows[0].needsReview).toBe(true);
  });

  it('validates class entries before saving', () => {
    const errors = validateClassEntry({
      subject: 'Math',
      weekday: 'Monday',
      startTime: '10:00',
      endTime: '09:00',
      room: '',
      teacher: '',
      reminderMinutesBefore: 10
    });
    expect(errors).toContain('End time must be after start time');
  });
});
