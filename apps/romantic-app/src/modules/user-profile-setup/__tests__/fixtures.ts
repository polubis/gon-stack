import type { Schema } from '../../../shared/server-contracts/schemas/get-user-profile-questions';
import type { InferOut } from '../../../shared/server-contracts/extraction';

export type Config = InferOut<Schema['out'], 200>;
type Group = Config['groups'][number];
type Question = Group['questions'][number];

export const nickname: Question = {
  id: 1,
  key: 'nickname',
  label: 'Nickname',
  category: 'About you',
  type: 'text',
  constraints: { min: 2, max: 30, required: true },
  value: '',
};

export const motto: Question = {
  id: 2,
  key: 'couple_motto',
  label: 'Your motto',
  category: 'About you',
  type: 'text',
  constraints: { min: 0, max: 120, required: false },
  value: '',
};

export const age: Question = {
  id: 3,
  key: 'age',
  label: 'Age',
  category: 'About you',
  type: 'numeric',
  constraints: { min: 18, max: 120, required: true },
  value: 18,
};

export const vibe: Question = {
  id: 4,
  key: 'vibe',
  label: 'Pick a vibe',
  category: 'Style',
  type: 'select',
  constraints: { min: 0, max: 0, required: true },
  options: [
    { value: 'warm', label: 'Warm evenings' },
    { value: 'wild', label: 'Wild trips' },
  ],
  value: '',
};

export const coziness: Question = {
  id: 5,
  key: 'coziness',
  label: 'Coziness',
  category: 'Comfort',
  type: 'slide',
  constraints: { min: 1, max: 10, required: true },
  badges: { min: 'Low', max: 'High' },
  value: 5,
};

export const config = (
  ...steps: { label: string; questions: Question[] }[]
): Config => ({
  code: 200,
  groups: steps.map((step, index) => ({
    id: index + 1,
    key: `step-${index + 1}`,
    label: step.label,
    description: `${step.label} description`,
    questions: step.questions,
  })),
});
