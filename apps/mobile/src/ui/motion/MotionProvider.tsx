import { ReactNode, useEffect, useMemo, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { MotionPreferencesContext, resolveAppMotionPreferences } from "./useMotionPreferences";
import { AppTheme } from "../theme/tokens";

type MotionProviderProps = {
  children: ReactNode;
  theme: AppTheme;
};

export function MotionProvider({ children, theme }: MotionProviderProps) {
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState(false);

  useEffect(() => {
    let isActive = true;

    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (isActive) {
          setReduceMotionEnabled(Boolean(value));
        }
      })
      .catch(() => undefined);

    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", (value) => {
      if (isActive) {
        setReduceMotionEnabled(Boolean(value));
      }
    });

    return () => {
      isActive = false;
      subscription.remove();
    };
  }, []);

  const value = useMemo(
    () => resolveAppMotionPreferences(theme, reduceMotionEnabled),
    [reduceMotionEnabled, theme]
  );

  return <MotionPreferencesContext.Provider value={value}>{children}</MotionPreferencesContext.Provider>;
}
