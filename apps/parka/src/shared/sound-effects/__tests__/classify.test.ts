import { describe, expect, it } from 'vitest';
import { classifyWrite } from '../domain/classify';

describe('classifying writes', () => {
  it.each([
    ['POST', '/api/time/tasks/', 'create'],
    ['PUT', '/api/expenses/e-1/', 'edit'],
    ['PATCH', '/api/time/tasks/t-1', 'edit'],
    ['DELETE', '/api/categories/c-1/', 'delete'],
  ])('%s %s sounds as %s', (method, path, kind) => {
    expect(classifyWrite(method, path)).toBe(kind);
  });

  it.each([
    ['GET', '/api/time/tasks/'],
    ['POST', '/api/auth/login/'],
    ['PUT', '/api/settings/'],
    ['PUT', '/api/knowledge/progress/'],
    ['PUT', '/api/notifications/read-all/'],
  ])('%s %s stays silent', (method, path) => {
    expect(classifyWrite(method, path)).toBeNull();
  });
});
