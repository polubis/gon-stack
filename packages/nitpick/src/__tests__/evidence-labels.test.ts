import { describe, expect, test } from 'vitest';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const source = join(
  import.meta.dirname,
  '../../../../.nitpick/skills/evidence/labels.mjs',
);

type Rect = { x: number; y: number; w: number; h: number };
type Spot = { x: number; y: number } | null;
type Labels = {
  place: (input: {
    box: Rect;
    size: { w: number; h: number };
    obstacles: Rect[];
    bounds: Rect;
    avoid?: Rect[];
    anywhere?: boolean;
  }) => Spot;
};

const { place }: Labels = await import(pathToFileURL(source).href);

const size = { w: 100, h: 20 };
const bounds = { x: 0, y: 0, w: 400, h: 2000 };
const box = { x: 0, y: 1200, w: 400, h: 60 };
const overlaps = (spot: Spot, r: Rect) =>
  !!spot &&
  spot.x < r.x + r.w &&
  spot.x + size.w > r.x &&
  spot.y < r.y + r.h &&
  spot.y + size.h > r.y;

describe('evidence labels', () => {
  test('label sits above a box with room', () => {
    expect(place({ box, size, obstacles: [], bounds })).toEqual({
      x: 0,
      y: 1178,
    });
  });

  test('label of stacked full-width blocks does not cover text above or below', () => {
    const text = [
      { x: 0, y: 1150, w: 400, h: 50 },
      { x: 0, y: 1205, w: 200, h: 55 },
      { x: 0, y: 1260, w: 400, h: 50 },
    ];
    const spot = place({ box, size, obstacles: text, bounds });

    expect(spot).not.toBeNull();
    expect(text.some((r) => overlaps(spot, r))).toBe(false);
  });

  test('label stays off a neighbouring box while another spot exists', () => {
    const above = { x: 0, y: 1140, w: 400, h: 60 };

    expect(place({ box, size, obstacles: [], avoid: [above], bounds })).toEqual(
      { x: 0, y: 1262 },
    );
    expect(
      place({ box, size, obstacles: [], avoid: [bounds], bounds }),
    ).toEqual({ x: 0, y: 1178 });
  });

  test('no spot next to the box: none, or the nearest free one on request', () => {
    const text = [{ x: 0, y: 1000, w: 400, h: 500 }];

    expect(place({ box, size, obstacles: text, bounds })).toBeNull();
    const spot = place({ box, size, obstacles: text, bounds, anywhere: true });
    expect(spot).not.toBeNull();
    expect(overlaps(spot, text[0]!)).toBe(false);
  });

  test('page full of text leaves no spot at all', () => {
    expect(
      place({ box, size, obstacles: [bounds], bounds, anywhere: true }),
    ).toBeNull();
  });
});
