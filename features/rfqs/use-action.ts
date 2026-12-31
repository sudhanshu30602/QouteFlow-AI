import { useRef, useState, useTransition } from "react";

/** Runs an action and keeps its error. On success the page re-renders with the saved values. */
export function useAction() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  // Two quick clicks can come before `pending` disables the button.
  const busy = useRef(false);
  const run = (action: () => Promise<{ error: string } | undefined>, onSaved?: () => void) => {
    if (busy.current) return;
    busy.current = true;
    setError(undefined);
    start(async () => {
      try {
        const result = await action();
        start(() => {
          setError(result?.error);
          if (!result) onSaved?.();
        });
      } finally {
        busy.current = false;
      }
    });
  };
  return { pending, error, run };
}
