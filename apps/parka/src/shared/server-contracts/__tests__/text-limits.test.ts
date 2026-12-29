import { describe, expect, it } from 'vitest';
import {
  createKnowledgeCatalogSchema,
  createKnowledgeReelSchema,
  createKnowledgeTopicSchema,
  updateKnowledgeCatalogSchema,
  updateKnowledgeReelSchema,
  updateKnowledgeTopicSchema,
} from '../schemas/knowledge';
import {
  createTaskCommentSchema,
  createTimeBacklogTaskSchema,
  createTimeRecurringSchema,
  createTimeTaskSchema,
  createTimeTemplateSchema,
  updateTaskCommentSchema,
  updateTimeBacklogTaskSchema,
  updateTimeTaskSchema,
  updateTimeTemplateSchema,
} from '../schemas/time';

const ID = '00000000-0000-4000-8000-000000000001';

const TASK = {
  id: 't-1',
  title: 'Raport',
  categoryId: 'work',
  priorityId: 'high',
  day: '2026-10-20',
  at: null,
  done: false,
  interval: 'daily',
  startDate: '2026-10-20',
};

const CATALOG = {
  id: ID,
  categoryId: null,
  name: 'SQL',
  description: '',
  position: 0,
};

const TOPIC = {
  id: ID,
  catalogId: ID,
  title: 'RLS',
  description: '',
  tagIds: [],
  studyDay: null,
  inBacklog: true,
  position: 0,
};

const REEL = { id: ID, topicId: ID, body: 'x', position: 0 };

type Contract = () => {
  shape: {
    in: { safeParseAsync: (input: unknown) => Promise<{ success: boolean }> };
  };
};

const CASES: [string, Contract, object, string, number][] = [
  ['new task', createTimeTaskSchema, TASK, 'description', 7500],
  ['edited task', updateTimeTaskSchema, TASK, 'description', 7500],
  ['new backlog task', createTimeBacklogTaskSchema, TASK, 'description', 7500],
  ['backlog task', updateTimeBacklogTaskSchema, TASK, 'description', 7500],
  ['new rule', createTimeRecurringSchema, TASK, 'description', 7500],
  ['new template', createTimeTemplateSchema, TASK, 'description', 7500],
  ['edited template', updateTimeTemplateSchema, TASK, 'description', 7500],
  ['new comment', createTaskCommentSchema, { id: 't-1' }, 'body', 3000],
  ['edited comment', updateTaskCommentSchema, { id: ID }, 'body', 3000],
  ['new catalog', createKnowledgeCatalogSchema, CATALOG, 'description', 750],
  ['edited catalog', updateKnowledgeCatalogSchema, CATALOG, 'description', 750],
  ['new lesson', createKnowledgeTopicSchema, TOPIC, 'description', 750],
  ['edited lesson', updateKnowledgeTopicSchema, TOPIC, 'description', 750],
  ['new reel', createKnowledgeReelSchema, REEL, 'body', 12000],
  ['edited reel', updateKnowledgeReelSchema, REEL, 'body', 12000],
];

describe('long text limits', () => {
  it.each(CASES)(
    '%s takes the maximum and refuses one character more',
    async (_, contract, input, field, max) => {
      const accepts = async (length: number) =>
        (
          await contract().shape.in.safeParseAsync({
            ...input,
            [field]: 'x'.repeat(length),
          })
        ).success;

      expect(await accepts(max)).toBe(true);
      expect(await accepts(max + 1)).toBe(false);
    },
  );
});
