import React from 'react';
import { Flame, Hand } from 'lucide-react';

interface ActionTutorialBubbleProps {
  text: string;
  pointer?: 'up' | 'down' | 'none';
  handDirection?: 'up' | 'down' | 'none';
  showFlame?: boolean;
  stepIndex: number;
  totalSteps?: number;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

/**
 * Soft, light, non-blocking coach-mark bubble (light bg, dark ink, pink accent).
 * Outer wrapper stays pointer-events-none so scrolling and underlying gestures always work.
 */
export const ActionTutorialBubble: React.FC<ActionTutorialBubbleProps> = ({
  text,
  pointer = 'none',
  handDirection = 'none',
  showFlame = false,
  stepIndex,
  totalSteps = 4,
  actionLabel,
  onAction,
  className = '',
}) => {
  return (
    <div
      className={`pointer-events-none relative flex flex-col items-center ${className}`}
      role="status"
      aria-live="polite"
    >
      {/* Top caret pointing to the element above */}
      {pointer === 'up' && (
        <span
          aria-hidden="true"
          className="-mb-1.5 z-10 h-3 w-3 rotate-45 border-t border-l border-[#F3D7E4] bg-[#FFFDFE]"
        />
      )}

      <div className="animate-tutorial-bubble relative w-full max-w-[332px] rounded-[18px] border border-[#F3D7E4] bg-[#FFFDFE]/98 px-3.5 py-2.5 text-[#0A0A0A] shadow-[0_14px_34px_-12px_rgba(10,10,10,0.42)] backdrop-blur-sm">
        <div className="flex items-start gap-2.5">
          {showFlame ? (
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFEAF2]">
              <span
                aria-hidden="true"
                className="animate-flame-glow absolute inset-0 rounded-full bg-[#FF2E7A]/25 blur-[6px]"
              />
              <span className="animate-flame-ignite relative flex items-center justify-center">
                <Flame
                  className="animate-flame-flicker h-5.5 w-5.5 fill-[#FF2E7A] text-[#E01E63]"
                  aria-hidden="true"
                />
              </span>
            </div>
          ) : handDirection !== 'none' ? (
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFEAF2] text-[#FF2E7A]"
              aria-hidden="true"
            >
              <Hand
                className={`h-4 w-4 ${
                  handDirection === 'down'
                    ? 'rotate-180 animate-tutorial-hand-down'
                    : 'animate-tutorial-hand-up'
                }`}
              />
            </div>
          ) : (
            <span
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#FF2E7A]"
              aria-hidden="true"
            />
          )}

          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold leading-[1.38] text-[#0A0A0A]">{text}</p>

            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1" aria-hidden="true">
                {Array.from({ length: totalSteps }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-1 rounded-full transition-all duration-300 ${
                      i + 1 === stepIndex
                        ? 'w-4 bg-[#FF2E7A]'
                        : i + 1 < stepIndex
                          ? 'w-1.5 bg-[#FF2E7A]/45'
                          : 'w-1.5 bg-[#E7D8DF]'
                    }`}
                  />
                ))}
              </div>

              {actionLabel && onAction && (
                <button
                  type="button"
                  onClick={onAction}
                  className="pointer-events-auto rounded-full bg-[#FFEAF2] px-2.5 py-1 text-[11.5px] font-bold text-[#C91456] transition-colors hover:bg-[#FF2E7A] hover:text-white active:scale-95"
                >
                  {actionLabel}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom caret pointing to the element below */}
      {pointer === 'down' && (
        <span
          aria-hidden="true"
          className="-mt-1.5 z-10 h-3 w-3 rotate-45 border-r border-b border-[#F3D7E4] bg-[#FFFDFE]"
        />
      )}
    </div>
  );
};
