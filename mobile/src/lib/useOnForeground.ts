import { useEffect, useRef } from "react";
import { AppState } from "react-native";

/** Runs the callback whenever the app comes back to the foreground. */
export function useOnForeground(callback: () => void) {
  const ref = useRef(callback);
  ref.current = callback;
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") ref.current();
    });
    return () => sub.remove();
  }, []);
}

export function errorMessage(e: unknown, fallback: string): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "message" in e && typeof e.message === "string") return e.message;
  return fallback;
}
