import { z } from 'zod';

import { BadRequest } from '../../core/error-handling';
import { withZodSchema } from '../zod';

const shape = () =>
  z.object({
    in: z.object({ user: z.object({ age: z.coerce.number() }) }),
    out: z.object({ ok: z.boolean() }),
  });

describe('input check', () => {
  it('gives back the parsed input', async () => {
    const { parseInput } = withZodSchema({ schema: shape });

    await expect(parseInput({ user: { age: '7' } })).resolves.toEqual({
      user: { age: 7 },
    });
  });

  it('names the invalid field in a bad request', async () => {
    const { parseInput } = withZodSchema({ schema: shape });

    const result = parseInput({ user: { age: 'old' } });

    await expect(result).rejects.toThrow(BadRequest);
    await expect(result).rejects.toThrow(
      /^Invalid request payload: user\.age: /,
    );
  });

  it('points at the root when the whole payload is wrong', async () => {
    const { parseInput } = withZodSchema({ schema: shape });

    await expect(parseInput(null)).rejects.toThrow(
      /^Invalid request payload: root: /,
    );
  });
});

describe('output check', () => {
  it('drops fields the contract does not declare', async () => {
    const { parseOutput } = withZodSchema({ schema: shape });

    await expect(
      parseOutput({ ok: true, secret: 'token' }),
    ).resolves.toStrictEqual({ ok: true });
  });

  it('refuses a result that breaks the contract', async () => {
    const { parseOutput } = withZodSchema({ schema: shape });

    await expect(parseOutput({ ok: 'yes' })).rejects.toThrow(
      /^Invalid response payload: ok: /,
    );
  });
});

describe('contract', () => {
  it('is built once, on first use', async () => {
    const schema = vi.fn(shape);
    const contract = withZodSchema({ schema });
    expect(schema).not.toHaveBeenCalled();

    await contract.parseOutput({ ok: true });
    await contract.parseInput({ user: { age: 1 } });

    expect(schema).toHaveBeenCalledTimes(1);
  });

  it('passes unexpected failures through untouched', async () => {
    const failure = new Error('boom');
    const { parseInput } = withZodSchema({
      schema: () =>
        z.object({
          in: z.string().transform(() => {
            throw failure;
          }),
          out: z.string(),
        }),
    });

    await expect(parseInput('x')).rejects.toBe(failure);
  });
});
