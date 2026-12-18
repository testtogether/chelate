import { useMemo } from 'react';
import katex from 'katex';

interface KatexMathProps {
  math: string;
  displayMode?: boolean;
  className?: string;
}

export function KatexMath({ math, displayMode = false, className = '' }: KatexMathProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        throwOnError: false,
        displayMode,
        strict: false,
      });
    } catch {
      return math;
    }
  }, [math, displayMode]);

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

