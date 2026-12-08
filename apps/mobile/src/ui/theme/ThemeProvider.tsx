import { createContext, ReactNode, useContext } from "react";
import { appTheme, AppTheme } from "./tokens";
import { MotionProvider } from "../motion/MotionProvider";

const ThemeContext = createContext<AppTheme | null>(null);

type ThemeProviderProps = {
  children: ReactNode;
};

export function ThemeProvider({ children }: ThemeProviderProps) {
  return (
    <ThemeContext.Provider value={appTheme}>
      <MotionProvider theme={appTheme}>{children}</MotionProvider>
    </ThemeContext.Provider>
  );
}

export function useAppTheme(): AppTheme {
  const value = useContext(ThemeContext);

  if (!value) {
    throw new Error("useAppTheme must be used within ThemeProvider");
  }

  return value;
}
