"use client";

import { motion, MotionConfig } from "motion/react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { STAGE_DESCRIPTIONS, TIMELINE_STAGES } from "./constants";

interface ServiceTimelineProps {
  activeStageIdx: number;
  showAllTimelineStages: boolean;
  setShowAllTimelineStages: (show: boolean) => void;
}

/** One list for every screen size, so phone and desktop always agree. */
export function ServiceTimeline({
  activeStageIdx,
  showAllTimelineStages,
  setShowAllTimelineStages,
}: ServiceTimelineProps) {
  const total = TIMELINE_STAGES.length;
  const lastIdx = total - 1;
  const delivered = activeStageIdx === lastIdx;
  const percent = Math.max(0, Math.min(100, Math.round(((activeStageIdx + 1) / total) * 100)));

  return (
    <MotionConfig reducedMotion="user">
      <section className="ruled">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-xl font-bold text-navy-900">Progress</h3>
          <p className="text-sm text-slate-600 tabular">
            Stage {activeStageIdx + 1} of {total}
            {delivered ? ", delivered" : activeStageIdx < 0 ? ", cancelled" : ""}
          </p>
        </div>

        <div
          role="progressbar"
          aria-label="Service progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"
        >
          <motion.div
            className={`h-full w-full origin-left ${delivered ? "bg-emerald-700" : "bg-primary"}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: percent / 100 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
          />
        </div>

        <ol className="mt-6">
          {TIMELINE_STAGES.map((st, idx) => {
            const isDone = idx < activeStageIdx || (delivered && idx === lastIdx);
            const isCurrent = idx === activeStageIdx && !delivered;
            const isHere = idx === activeStageIdx;
            const collapsed = !showAllTimelineStages && !isHere;
            return (
              <li
                key={st.key}
                aria-current={isHere ? "step" : undefined}
                className={`relative gap-4 pb-5 last:pb-0 ${collapsed ? "hidden md:flex" : "flex"}`}
              >
                {idx < lastIdx && (
                  <span
                    aria-hidden
                    className={`absolute left-[13px] top-7 bottom-0 w-0.5 bg-slate-200 ${showAllTimelineStages ? "" : "hidden md:block"}`}
                  >
                    {idx < activeStageIdx && (
                      <motion.span
                        className="block h-full w-full origin-top bg-primary"
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.2, delay: 0.1 + idx * 0.1 }}
                      />
                    )}
                  </span>
                )}
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular ${
                    isDone
                      ? "bg-emerald-700 text-white"
                      : isCurrent
                      ? "bg-primary text-white ring-4 ring-primary-100"
                      : "border-2 border-slate-300 bg-white text-slate-600"
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" aria-label="Done" /> : idx + 1}
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className={`font-semibold ${isCurrent ? "text-lg leading-6 text-primary-700" : isDone ? "text-navy-900" : "text-slate-600"}`}>
                    {st.label}
                    {isCurrent && <span className="sr-only"> (current status)</span>}
                  </p>
                  {isHere && (
                    <p className="mt-1 max-w-xl text-navy-700">
                      {STAGE_DESCRIPTIONS[idx] || "Service order is being processed by our shop technician."}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <button
          type="button"
          aria-expanded={showAllTimelineStages}
          onClick={() => setShowAllTimelineStages(!showAllTimelineStages)}
          className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary-700 md:hidden"
        >
          {showAllTimelineStages ? "Hide stage history" : `View all ${total} stages`}
          {showAllTimelineStages ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </section>
    </MotionConfig>
  );
}
