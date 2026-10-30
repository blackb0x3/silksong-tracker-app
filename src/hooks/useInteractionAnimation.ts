import { useLayoutEffect, type RefObject } from "react";

const entrances = {
  preview: { duration: 160, offset: 4, opacity: .7 },
  dialog: { duration: 140, offset: 4, opacity: .7 },
  selection: { duration: 120, offset: 0, opacity: .8 },
  feedback: { duration: 200, offset: 0, opacity: .7 },
};

/** Animate a small surface after an explicit interaction, never tracking data.
 * A null trigger suppresses initial feedback. Callers advance it only on actions.
 * No state, focus or unmount waits for motion, and no animation retains styles. */
export function useInteractionAnimation<T extends HTMLElement>(
  ref: RefObject<T | null>, trigger: number | string | null, kind: keyof typeof entrances,
) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (trigger === null || !element?.animate || typeof matchMedia !== "function") return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;
    const { duration, offset, opacity } = entrances[kind];
    const animation = element.animate([
      { opacity, transform: `translateY(${offset}px)` },
      { opacity: 1, transform: "translateY(0)" },
    ], { duration, easing: "ease-out" });
    const reduce = () => {
      if (preference.matches) animation.cancel();
    };
    preference.addEventListener("change", reduce);
    return () => {
      preference.removeEventListener("change", reduce);
      animation.cancel();
    };
  }, [ref, trigger, kind]);
}
