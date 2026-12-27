import { useMemo } from 'react';
import katex from 'katex';
import { parseMathSegments } from '../../lib/math';

interface MathTextProps {
  text: string;
  className?: string;
}

export function MathText({ text, className }: MathTextProps) {
  const segments = useMemo(() => parseMathSegments(text), [text]);

  return (
    <div className={className}>
      {segments.map((seg, index) => {
        if (seg.type === 'text') {
          return <span key={index}>{seg.value}</span>;
        }
        const html = katex.renderToString(seg.value, {
          displayMode: seg.display,
          throwOnError: false,
          strict: 'ignore',
          trust: false,
        });
        if (seg.display) {
          return (
            <div
              key={index}
              className="my-1.5 overflow-x-auto py-0.5"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return (
          <span
            key={index}
            className="inline-block align-middle"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </div>
  );
}
