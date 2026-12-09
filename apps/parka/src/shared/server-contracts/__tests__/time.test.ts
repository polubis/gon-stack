import { describe, expect, it } from 'vitest';
import {
  createTimeBacklogTaskSchema,
  updateTimeBacklogTaskSchema,
  createTimePrioritySchema,
  createTimeTemplateSchema,
  deleteTimePrioritySchema,
  updateTimePrioritySchema,
  createTimeRecurringSchema,
  createTimeTaskSchema,
  listTimeSchema,
} from '../schemas/time';

const TASK = {
  id: 't-1',
  title: 'Raport',
  categoryId: 'work',
  priorityId: 'high',
  day: '2026-10-20',
  at: '09:00',
  done: false,
};

describe('time contracts', () => {
  it('trims the title of a task', () => {
    const parsed = createTimeTaskSchema().shape.in.parse({
      ...TASK,
      title: '  Raport ',
    });

    expect(parsed.title).toBe('Raport');
  });

  it('treats a task as not in progress by default', () => {
    expect(createTimeTaskSchema().shape.in.parse(TASK).inProgress).toBe(false);
  });

  it('accepts a task in progress', () => {
    expect(
      createTimeTaskSchema().shape.in.parse({ ...TASK, inProgress: true })
        .inProgress,
    ).toBe(true);
  });

  it('accepts a title of 160 characters', () => {
    expect(
      createTimeTaskSchema().shape.in.safeParse({
        ...TASK,
        title: 'x'.repeat(160),
      }).success,
    ).toBe(true);
  });

  it('treats a missing description as none', () => {
    expect(createTimeTaskSchema().shape.in.parse(TASK).description).toBeNull();
  });

  it('trims the description of a task', () => {
    const parsed = createTimeTaskSchema().shape.in.parse({
      ...TASK,
      description: '  notatki \n',
    });

    expect(parsed.description).toBe('notatki');
  });

  it('accepts a description of 5000 characters and rejects 5001', () => {
    const parse = (description: string) =>
      createTimeTaskSchema().shape.in.safeParse({ ...TASK, description })
        .success;

    expect(parse('x'.repeat(5000))).toBe(true);
    expect(parse('x'.repeat(5001))).toBe(false);
  });

  it('accepts a description on a backlog task and a rule', () => {
    expect(
      createTimeBacklogTaskSchema().shape.in.parse({
        id: 'b-1',
        title: 'Dentysta',
        categoryId: 'health',
        priorityId: 'medium',
        description: 'Zadzwonić rano',
      }).description,
    ).toBe('Zadzwonić rano');
  });

  it('accepts a whole-day task', () => {
    expect(
      createTimeTaskSchema().shape.in.safeParse({ ...TASK, at: null }).success,
    ).toBe(true);
  });

  it.each([
    ['a blank title', { title: '   ' }],
    ['a too long title', { title: 'x'.repeat(161) }],
    ['a malformed day', { day: '20.10.2026' }],
    ['an hour out of range', { at: '24:00' }],
    ['a time with seconds', { at: '09:00:00' }],
  ])('rejects a task with %s', (_, patch) => {
    expect(
      createTimeTaskSchema().shape.in.safeParse({ ...TASK, ...patch }).success,
    ).toBe(false);
  });

  it.each([0, 11, 2.5])('rejects the priority value %s', (value) => {
    expect(
      createTimePrioritySchema().shape.in.safeParse({
        id: 'p-1',
        name: 'Pilny',
        value,
      }).success,
    ).toBe(false);
  });

  it.each([0, 11, 2.5])(
    'rejects updating a priority to the value %s',
    (value) => {
      expect(
        updateTimePrioritySchema().shape.in.safeParse({
          id: 'p-1',
          name: 'Pilny',
          value,
        }).success,
      ).toBe(false);
    },
  );

  it('accepts renaming a priority to a value from 1 to 10', () => {
    expect(
      updateTimePrioritySchema().shape.in.safeParse({
        id: 'p-1',
        name: 'Pilny',
        value: 10,
      }).success,
    ).toBe(true);
  });

  it('needs an id to delete a priority and can answer with a conflict', () => {
    const schema = deleteTimePrioritySchema().shape;

    expect(schema.in.safeParse({ id: '' }).success).toBe(false);
    expect(schema.in.safeParse({ id: 'p-1' }).success).toBe(true);
    expect(
      schema.out.safeParse({
        code: 409,
        type: 'conflict',
        message: 'Still referenced by other records',
      }).success,
    ).toBe(true);
  });

  it('requires the end of a listing', () => {
    expect(
      listTimeSchema().shape.in.safeParse({ from: '2026-10-19' }).success,
    ).toBe(false);
  });

  it('lists every task when only the end is given', () => {
    expect(
      listTimeSchema().shape.in.safeParse({ to: '2027-12-31' }).success,
    ).toBe(true);
  });

  it('rejects a range that ends before it starts', () => {
    expect(
      listTimeSchema().shape.in.safeParse({
        from: '2026-10-20',
        to: '2026-10-19',
      }).success,
    ).toBe(false);
  });

  it('defaults the device and the rule of a task to none', () => {
    const parsed = createTimeTaskSchema().shape.in.parse(TASK);

    expect(parsed).toMatchObject({
      device: null,
      recurringId: null,
      occurrenceDate: null,
    });
  });

  it('accepts a task with a device', () => {
    const parsed = createTimeTaskSchema().shape.in.parse({
      ...TASK,
      device: { id: 'device-1', name: 'Chrome on Windows', type: 'desktop' },
    });

    expect(parsed.device).toMatchObject({ id: 'device-1', type: 'desktop' });
  });
});

describe('time recurring contracts', () => {
  const RULE = {
    id: 'r-1',
    title: 'Siłownia',
    categoryId: 'health',
    priorityId: 'medium',
    at: '18:00',
    interval: 'weekly',
    startDate: '2026-10-20',
  };

  it('defaults a rule to active without an end', () => {
    const parsed = createTimeRecurringSchema().shape.in.parse(RULE);

    expect(parsed).toMatchObject({
      active: true,
      endDate: null,
      lastMaterializedDate: null,
    });
  });

  it('accepts a daily rule', () => {
    expect(
      createTimeRecurringSchema().shape.in.safeParse({
        ...RULE,
        interval: 'daily',
      }).success,
    ).toBe(true);
  });

  it.each([
    ['an unknown interval', { interval: 'hourly' }],
    ['a blank title', { title: ' ' }],
    ['a malformed start', { startDate: '20.10.2026' }],
    ['an hour out of range', { at: '25:00' }],
  ])('rejects a rule with %s', (_, patch) => {
    expect(
      createTimeRecurringSchema().shape.in.safeParse({ ...RULE, ...patch })
        .success,
    ).toBe(false);
  });
});

describe('time backlog contract', () => {
  const BACKLOG_TASK = {
    id: 'b-1',
    title: 'Dentysta',
    categoryId: 'health',
    priorityId: 'medium',
  };

  it('accepts a task without a day or an hour', () => {
    expect(
      createTimeBacklogTaskSchema().shape.in.safeParse(BACKLOG_TASK).success,
    ).toBe(true);
  });

  it('accepts an edit of a backlog task', () => {
    expect(
      updateTimeBacklogTaskSchema().shape.in.safeParse(BACKLOG_TASK).success,
    ).toBe(true);
  });

  it.each([
    ['a blank title', { title: '  ' }],
    ['a too long title', { title: 'x'.repeat(161) }],
    ['a missing category', { categoryId: '' }],
  ])('rejects a backlog task with %s', (_, patch) => {
    expect(
      createTimeBacklogTaskSchema().shape.in.safeParse({
        ...BACKLOG_TASK,
        ...patch,
      }).success,
    ).toBe(false);
  });
});

describe('time template contract', () => {
  const TEMPLATE = {
    id: 'tpl-1',
    title: 'Raport',
    categoryId: 'work',
    priorityId: 'high',
    at: null,
  };

  it('accepts a template without a description', () => {
    const parsed = createTimeTemplateSchema().shape.in.safeParse(TEMPLATE);

    expect(parsed.success && parsed.data.description).toBeNull();
  });

  it.each([
    ['an empty title', { title: ' ' }],
    ['a too long title', { title: 'x'.repeat(161) }],
    ['an hour out of range', { at: '24:00' }],
    ['a time with seconds', { at: '09:00:00' }],
  ])('rejects a template with %s', (_, patch) => {
    expect(
      createTimeTemplateSchema().shape.in.safeParse({ ...TEMPLATE, ...patch })
        .success,
    ).toBe(false);
  });
});
