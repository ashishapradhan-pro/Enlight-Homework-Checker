import { ArrowRight } from 'lucide-react';
import { SAMPLE_HOMEWORK } from '../data/samples';
import type { SampleHomework } from '../types/homework';

interface ExamplesViewProps {
  onSelectSample: (sample: SampleHomework, autoCheck: boolean) => void;
}

export function ExamplesView({ onSelectSample }: ExamplesViewProps) {
  return (
    <div className="mx-auto max-w-[1160px] space-y-8">
      <div className="max-w-2xl space-y-2">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#141922] text-balance">
          Sample student homework
        </h1>
        <p className="text-[15px] leading-relaxed text-[#5A6475]">
          Load any draft below into the editor to see how Enlight Homework Checker highlights spelling slips, grammar rules, and sentence construction improvements tailored to each grade level.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {SAMPLE_HOMEWORK.map((sample) => (
          <article
            key={sample.id}
            className="flex flex-col justify-between rounded-xl border border-[#E2E5EC] bg-white p-6 transition-colors hover:border-[#CBD5E1]"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B]">
                <span>{sample.gradeLevel}</span>
                <span aria-hidden="true">·</span>
                <span>{sample.assignmentType}</span>
              </div>

              <h2 className="font-display text-xl font-semibold text-[#141922]">
                {sample.title}
              </h2>

              <p className="text-xs font-medium text-[#4338CA]">
                {sample.focusSummary}
              </p>

              <p className="line-clamp-4 font-display text-[15px] leading-relaxed text-[#3B4454]">
                {sample.text}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-[#ECEFF4] pt-4">
              <button
                type="button"
                onClick={() => onSelectSample(sample, true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
              >
                Open and check
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onSelectSample(sample, false)}
                className="text-xs font-semibold text-[#475569] hover:text-[#141922] hover:underline cursor-pointer"
              >
                Load into editor
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
