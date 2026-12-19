import { validateWorkingHours } from './working-hours';
describe('working hours', () => {
  it('rejects reversed and overlapping slots', () => {
    expect(() =>
      validateWorkingHours([{ dayOfWeek: 1, startTime: '12:00', endTime: '09:00' }]),
    ).toThrow();
    expect(() =>
      validateWorkingHours([
        { dayOfWeek: 1, startTime: '09:00', endTime: '12:00' },
        { dayOfWeek: 1, startTime: '11:00', endTime: '14:00' },
      ]),
    ).toThrow();
  });
  it('allows adjacent windows and sorts them', () => {
    const slots = [
      { dayOfWeek: 2, startTime: '12:00', endTime: '14:00' },
      { dayOfWeek: 2, startTime: '09:00', endTime: '12:00' },
    ];
    expect(validateWorkingHours(slots)[0].startTime).toBe('09:00');
  });
});
