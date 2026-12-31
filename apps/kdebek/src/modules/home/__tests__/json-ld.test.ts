import { describe, expect, it } from 'vitest';

import { copy } from '../presentation/copy';
import { buildHomeJsonLd } from '../presentation/json-ld';
import {
  BOOKING_URL,
  CONTACT_EMAIL,
  CONTACT_PHONE,
} from '../presentation/links';

type Node = { '@type': string | string[]; '@id'?: string } & Record<
  string,
  unknown
>;

const DOMAIN = 'https://example.test';

const graph = () => buildHomeJsonLd(DOMAIN)['@graph'] as Node[];
const find = (type: string) =>
  graph().filter((node) =>
    Array.isArray(node['@type'])
      ? node['@type'].includes(type)
      : node['@type'] === type,
  );

describe('Home structured data', () => {
  it('declares schema.org context', () => {
    expect(buildHomeJsonLd(DOMAIN)['@context']).toBe('https://schema.org');
  });

  it('describes the business with contact details and address', () => {
    const [business] = find('LocalBusiness');

    expect(business).toMatchObject({
      '@id': `${DOMAIN}/#business`,
      url: `${DOMAIN}/`,
      telephone: CONTACT_PHONE,
      email: CONTACT_EMAIL,
      address: { addressCountry: 'PL', addressLocality: 'Olsztyn' },
    });
  });

  it('builds ids from the given domain', () => {
    const ids = graph().flatMap((node) => (node['@id'] ? [node['@id']] : []));

    expect(ids).toEqual([
      `${DOMAIN}/#business`,
      `${DOMAIN}/#person`,
      `${DOMAIN}/#website`,
    ]);
  });

  it('links the person to the business and back', () => {
    const [business] = find('LocalBusiness');
    const [person] = find('Person');

    expect(business?.employee).toEqual({ '@id': person?.['@id'] });
    expect(person?.worksFor).toEqual({ '@id': business?.['@id'] });
  });

  it('lists opening hours only for open days', () => {
    const [business] = find('LocalBusiness');
    const specs = business?.openingHoursSpecification as {
      dayOfWeek: string;
      opens: string;
      closes: string;
    }[];
    const slots = copy.offerPanel.openingHours.days
      .filter((day) => !day.closed)
      .flatMap((day) => day.slots);

    expect(specs).toHaveLength(slots.length);
    expect(
      specs.every((spec) => spec.dayOfWeek.startsWith('https://schema.org/')),
    ).toBe(true);
    expect(specs.every((spec) => /^\d{1,2}:\d{2}$/.test(spec.opens))).toBe(
      true,
    );
  });

  it('sums review counts of all review sources', () => {
    const [business] = find('LocalBusiness');

    expect(business?.aggregateRating).toMatchObject({
      '@type': 'AggregateRating',
      bestRating: '5',
      reviewCount: 118,
    });
  });

  it('lists both sessions of a day with a break', () => {
    const [business] = find('LocalBusiness');

    expect(business?.openingHoursSpecification).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dayOfWeek: 'https://schema.org/Thursday',
          opens: '07:00',
          closes: '15:15',
        }),
        expect.objectContaining({
          dayOfWeek: 'https://schema.org/Thursday',
          opens: '17:30',
          closes: '18:30',
        }),
      ]),
    );
  });

  it('turns listed prices into numbers', () => {
    const [massage] = find('Service').filter(
      (service) => service.name === 'Masaż leczniczy',
    );

    expect(massage?.offers).toEqual([
      expect.objectContaining({ price: 80 }),
      expect.objectContaining({ price: 150 }),
    ]);
  });

  it('publishes no offer for services without a price list', () => {
    const [prevention] = find('Service').filter(
      (service) => service.name === 'Profilaktyka',
    );

    expect(prevention).toBeDefined();
    expect(prevention).not.toHaveProperty('offers');
  });

  it('describes one service per grid item, provided by the business', () => {
    const services = find('Service');

    expect(services.map((service) => service.name)).toEqual(
      copy.servicesGrid.items.map((item) => item.title),
    );
    expect(
      services.every(
        (service) =>
          (service.provider as { '@id': string })['@id'] ===
          `${DOMAIN}/#business`,
      ),
    ).toBe(true);
  });

  it('offers priced bookings in PLN for services with variants', () => {
    const offers = find('Service').flatMap(
      (service) =>
        (service.offers as
          | { price: number; priceCurrency: string; url: string }[]
          | undefined) ?? [],
    );

    expect(offers.length).toBeGreaterThan(0);
    expect(
      offers.every(
        (offer) =>
          offer.priceCurrency === 'PLN' &&
          offer.url === BOOKING_URL &&
          Number.isFinite(offer.price) &&
          offer.price > 0,
      ),
    ).toBe(true);
  });

  it('points search engines at the official profiles', () => {
    const [business] = find('LocalBusiness');

    expect(business?.sameAs).toEqual(expect.arrayContaining([BOOKING_URL]));
    expect(business?.sameAs).toHaveLength(6);
  });

  it('names the business as publisher of the website', () => {
    const [website] = find('WebSite');

    expect(website?.publisher).toEqual({ '@id': `${DOMAIN}/#business` });
  });

  it('describes the website in Polish', () => {
    const [website] = find('WebSite');

    expect(website).toMatchObject({
      inLanguage: 'pl-PL',
      name: copy.meta.siteName,
    });
  });

  it('serializes to JSON without losing data', () => {
    const data = buildHomeJsonLd(DOMAIN);

    expect(JSON.parse(JSON.stringify(data))).toEqual(data);
  });
});
