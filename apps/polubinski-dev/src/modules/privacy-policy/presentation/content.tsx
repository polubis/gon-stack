import { copy } from './copy';

const Paragraph = ({
  parts,
}: {
  parts: (typeof copy.sections)[number]['paragraphs'][number];
}) =>
  typeof parts === 'string'
    ? parts
    : parts.map((part) =>
        typeof part === 'string' ? (
          part
        ) : (
          <a
            key={part.href}
            href={part.href}
            {...(part.href.startsWith('http') && {
              target: '_blank',
              rel: 'noopener noreferrer',
            })}
            className="font-500 text-primary-400 underline underline-offset-2"
          >
            {part.label}
          </a>
        ),
      );

export const Content = () => (
  <div className="space-y-10">
    {copy.sections.map((section) => (
      <div key={section.id} id={section.id} className="scroll-mt-28">
        <h2 className="text-h4 font-500 text-foreground">{section.title}</h2>
        <div className="mt-3 space-y-3">
          {section.paragraphs.map((paragraph) => (
            <p
              key={
                typeof paragraph === 'string'
                  ? paragraph
                  : paragraph
                      .map((part) =>
                        typeof part === 'string' ? part : part.href,
                      )
                      .join()
              }
              className="text-regular font-300 text-foreground-secondary"
            >
              <Paragraph parts={paragraph} />
            </p>
          ))}
        </div>
      </div>
    ))}
  </div>
);
