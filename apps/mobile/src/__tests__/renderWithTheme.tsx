import React, { ReactElement } from "react";
import renderer from "react-test-renderer";
import { ThemeProvider } from "../ui/theme/ThemeProvider";

export const renderWithTheme = (element: ReactElement): renderer.ReactTestRenderer => {
  return renderer.create(<ThemeProvider>{element}</ThemeProvider>);
};
