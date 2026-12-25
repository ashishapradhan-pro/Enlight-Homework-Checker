import { useMemo } from 'react';
import { computeWordDiff } from '../utils/highlights';

interface DiffCompareProps {
  originalText: string;
  revisedText: string;
  onUseRevised: () => void;
}

export function DiffCompare({
  originalText,
  revisedText,
  onUseRevised,
}: DiffCompareProps) {
  const diffTokens = useMemo(
    () => computeWordDiff(originalText, revisedText),
    [originalText, revisedText]
  );

  const hasChanges = originalText.trim() !== revisedText.trim();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEFF4] pb-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A6475]">
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded-sm bg-[#FFE4E6] px-1.5 py-0.5 text-[#9F1239] line-through">
              removed
            </span>
            Original phrasing
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded-sm bg-[#DCFCE7] px-1.5 py-0.5 text-[#166534]">
              added
            </span>
            Suggested improvement
          </span>
        </div>

        {hasChanges && (
          <button
            type="button"
            onClick={onUseRevised}
            className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Replace draft with revised text
          </button>
        )}
      </div>

      {hasChanges ? (
        <div className="whitespace-pre-wrap font-display text-[19px] leading-[1.82] text-[#1A202C]">
          {diffTokens.map((token, index) => {
            if (token.type === 'equal') {
              return <span key={index}>{token.value}</span>;
            }
            if (token.type === 'removed') {
              return (
                <del
                  key={index}
                  className="rounded-sm bg-[#FFE4E6] px-0.5 text-[#9F1239] decoration-[#BE123C]/70"
                >
                  {token.value}
                </del>
              );
            }
            return (
              <ins
                key={index}
                className="rounded-sm bg-[#DCFCE7] px-0.5 text-[#166534] no-underline"
              >
                {token.value}
              </ins>
            );
          })}
        </div>
      ) : (
        <p className="py-6 text-sm text-[#5A6475]">
          Your draft already matches the revised text — no further edits needed.
        </p>
      )}
    </div>
  );
}
