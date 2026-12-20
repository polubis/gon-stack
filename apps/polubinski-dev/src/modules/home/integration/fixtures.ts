import type { ScoreStats, Testimonial } from '../domain/models';

// Frozen stand-ins for the live 4markdown profile. Used only by the `e2e`
// build mode so visual baselines never depend on third-party data.
const testimonialFixtures: Testimonial[] = [
  {
    name: 'Anna Kowalska',
    position: 'Frontend Developer',
    content:
      'Mentoring pomógł mi uporządkować wiedzę i w pół roku awansować na mida. Każde spotkanie kończyło się konkretnym planem.',
  },
  {
    name: 'Piotr Nowak',
    position: 'Fullstack Developer',
    content:
      'Mocked interview dokładnie pokazał luki w mojej wiedzy. Dzięki feedbackowi zdobyłem ofertę, na której mi zależało. Polecam każdemu, kto celuje w wyższe stanowisko i chce przejść rekrutację bez stresu.',
  },
  {
    name: 'Ewa Wiśniewska',
    content:
      'Spokojne tempo, jasne wyjaśnienia i praktyczne zadania. Świetnie spędzony czas, który realnie zmienił moje podejście do pracy z kodem, architekturą oraz zespołem. Po kilku spotkaniach zaczęłam prowadzić code review i planować większe zadania, a wcześniej unikałam tych obowiązków.',
  },
  {
    name: 'Marek Zieliński',
    position: 'Backend Developer',
    content: 'Konkretnie i na temat. Warto.',
  },
];

const scoreStatsFixture: ScoreStats = {
  average: 9.6,
  count: 120,
  breakdown: { perfect: 98, good: 18, decent: 3, bad: 1, ugly: 0 },
};

export { testimonialFixtures, scoreStatsFixture };
