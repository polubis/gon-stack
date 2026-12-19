import { Content } from './content';
import { Header } from './header';
import { Intro } from './intro';

export const Main = () => (
  <>
    <Header />
    <main className="fluid page-section">
      <div className="mx-auto max-w-3xl">
        <Intro />

        <div className="mt-10">
          <Content />
        </div>
      </div>
    </main>
  </>
);
