import React, { useCallback, useEffect, useRef } from "react";

/* A button that only fires once it has been held down for `holdMs`.

   While it is held, red fills it from left to right; let go early and the
   fill drains away again, so a stray tap never throws away a half-written
   form. Works with a mouse, a finger, or Space / Enter held on the keyboard.

   The label is drawn twice: red on the empty button, and white inside the
   red fill, which is clipped to the progress so the text changes colour
   exactly where the fill has reached.

   The fill is moved by writing its style straight to the element each
   frame, not through React state, so holding the button re-renders nothing. */

const DRAIN_MS = 350; // how long a full button takes to empty after letting go

export default function HoldToCancelButton({
  onComplete,
  holdMs = 1000,
  label = "Hold to cancel",
  className = "",
}) {
  const fillRef = useRef(null);
  const progressRef = useRef(0);
  const holdingRef = useRef(false);
  const frameRef = useRef(0);
  const lastTimeRef = useRef(0);
  const doneRef = useRef(false);
  // The latest onComplete, so a re-render mid-hold does not restart the loop.
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const tick = useCallback(
    (now) => {
      // The first frame's timestamp can be a little earlier than the
      // performance.now() taken at the press.
      const elapsed = Math.max(0, now - lastTimeRef.current);
      lastTimeRef.current = now;

      const next = holdingRef.current
        ? progressRef.current + elapsed / holdMs
        : progressRef.current - elapsed / DRAIN_MS;
      progressRef.current = Math.min(1, Math.max(0, next));
      if (fillRef.current) {
        fillRef.current.style.clipPath = `inset(0 ${100 - progressRef.current * 100}% 0 0)`;
      }

      if (progressRef.current >= 1) {
        doneRef.current = true;
        holdingRef.current = false;
        navigator.vibrate?.(30);
        onCompleteRef.current?.();
        return;
      }
      if (progressRef.current <= 0 && !holdingRef.current) {
        frameRef.current = 0;
        return;
      }
      frameRef.current = requestAnimationFrame(tick);
    },
    [holdMs]
  );

  const start = () => {
    if (holdingRef.current || doneRef.current) return;
    holdingRef.current = true;
    if (!frameRef.current) {
      lastTimeRef.current = performance.now();
      frameRef.current = requestAnimationFrame(tick);
    }
  };

  const stop = () => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
  };

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const isHoldKey = (event) => event.key === " " || event.key === "Enter";
  const seconds = Math.round(holdMs / 100) / 10;

  return (
    <button
      type="button"
      aria-label={`${label}: press and hold for ${seconds} seconds`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        // Keeps the pointerup coming here even if the finger drifts off.
        event.currentTarget.setPointerCapture?.(event.pointerId);
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={(event) => {
        if (!isHoldKey(event)) return;
        event.preventDefault(); // no click, no form submit
        if (!event.repeat) start();
      }}
      onKeyUp={(event) => {
        if (isHoldKey(event)) stop();
      }}
      onBlur={stop}
      // A long press on a phone would otherwise open the text / share menu.
      onContextMenu={(event) => event.preventDefault()}
      className={`hold-cancel relative isolate inline-flex select-none items-center justify-center overflow-hidden whitespace-nowrap rounded-md border border-red-500/70 px-5 py-2.5 text-sm sm:text-base font-medium text-red-400 transition-colors duration-300 hover:border-red-500 ${className}`}
    >
      <span aria-hidden="true">{label}</span>
      <span
        ref={fillRef}
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center bg-red-500 !text-white will-change-[clip-path]"
        style={{ clipPath: "inset(0 100% 0 0)" }}
      >
        {label}
      </span>
    </button>
  );
}
