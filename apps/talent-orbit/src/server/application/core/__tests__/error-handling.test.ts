import { describe, expect, it } from 'vitest';

import {
  APIError,
  BadRequest,
  Forbidden,
  GatewayTimeout,
  InternalServer,
  NotFound,
  ServiceUnavailable,
  Unauthorized,
} from '../error-handling';

const cases = [
  { name: 'BadRequest', Error: BadRequest, code: 400, type: 'bad-request' },
  {
    name: 'Unauthorized',
    Error: Unauthorized,
    code: 401,
    type: 'unauthorized',
  },
  { name: 'Forbidden', Error: Forbidden, code: 403, type: 'forbidden' },
  { name: 'NotFound', Error: NotFound, code: 404, type: 'not-found' },
  {
    name: 'InternalServer',
    Error: InternalServer,
    code: 500,
    type: 'internal-server',
  },
  {
    name: 'ServiceUnavailable',
    Error: ServiceUnavailable,
    code: 503,
    type: 'service-unavailable',
  },
  {
    name: 'GatewayTimeout',
    Error: GatewayTimeout,
    code: 504,
    type: 'gateway-timeout',
  },
] as const;

describe.each(cases)('$name error', ({ Error: Err, code, type }) => {
  it('answers with its HTTP code and type', () => {
    expect(new Err().json()).toMatchObject({ code, type });
  });

  it('answers with a default message', () => {
    expect(new Err().json().message).toEqual(expect.any(String));
    expect(new Err().json().message).not.toBe('');
  });

  it('answers with a custom message when given', () => {
    const error = new Err('custom reason');

    expect(error.message).toBe('custom reason');
    expect(error.json()).toEqual({ code, type, message: 'custom reason' });
  });

  it('is recognised as itself only', () => {
    const others = cases.filter((other) => other.Error !== Err);

    expect(Err.is(new Err())).toBe(true);
    expect(others.some((other) => Err.is(new other.Error()))).toBe(false);
  });

  it('is recognised as an API error', () => {
    expect(APIError.is(new Err())).toBe(true);
  });

  it('can be thrown and caught like a regular error', () => {
    expect(() => {
      throw new Err('boom');
    }).toThrow('boom');
  });
});

describe('API error check', () => {
  it('rejects plain errors and other values', () => {
    expect(APIError.is(new Error('plain'))).toBe(false);
    expect(APIError.is('text')).toBe(false);
    expect(APIError.is(null)).toBe(false);
    expect(APIError.is({ code: 400, type: 'bad-request' })).toBe(false);
  });
});
