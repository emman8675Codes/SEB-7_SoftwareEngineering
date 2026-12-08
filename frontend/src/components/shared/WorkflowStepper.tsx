import { CheckCircle2, Clock } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { ALLOWED_PROGRESSION } from '@/data/cabuyaoData';
import type { WorkflowStatus } from '@/types/domain';

export function WorkflowStepper({ status }: { status: WorkflowStatus }) {
  const currentStepIdx = ALLOWED_PROGRESSION.indexOf(status);
  const progressValue =
    currentStepIdx >= 0
      ? ((currentStepIdx + 1) / ALLOWED_PROGRESSION.length) * 100
      : 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Resolution Progress Steps
        </span>
        <span className="mono text-xs font-medium text-muted-foreground">
          Step {Math.max(1, currentStepIdx + 1)} of {ALLOWED_PROGRESSION.length}
        </span>
      </div>

      <Progress value={progressValue} aria-label="Concern resolution progress" className="h-2" />

      <div
        className="grid grid-cols-1 gap-2 sm:grid-cols-4"
        role="list"
        aria-label="Concern resolution steps"
      >
        {ALLOWED_PROGRESSION.map((step, idx) => {
          const isComplete =
            idx < currentStepIdx || (idx === currentStepIdx && step === 'Resolved');
          const isCurrent = idx === currentStepIdx && step !== 'Resolved';

          return (
            <div
              key={step}
              role="listitem"
              className={`flex flex-col gap-1 rounded-lg border p-3 transition-colors ${
                isComplete
                  ? 'border-emerald-300 bg-emerald-50/70'
                  : isCurrent
                    ? 'border-primary bg-primary/5 ring-2 ring-primary/15'
                    : 'border-border bg-muted/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Step {idx + 1}
                </span>
                {isComplete ? (
                  <CheckCircle2 className="size-4 text-emerald-700" aria-hidden="true" />
                ) : isCurrent ? (
                  <Clock className="size-4 text-primary" aria-hidden="true" />
                ) : null}
              </div>
              <div className="text-sm font-bold text-foreground">{step}</div>
              <div className="text-xs text-muted-foreground">
                {isComplete ? 'Completed' : isCurrent ? 'Current Stage' : 'Pending'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
