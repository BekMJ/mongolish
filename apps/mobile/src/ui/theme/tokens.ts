import { Platform, TextStyle } from "react-native";

type FontWeight = NonNullable<TextStyle["fontWeight"]>;

type TypographyToken = {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  fontWeight: FontWeight;
  letterSpacing?: number;
};

type ShadowToken = {
  shadowColor: string;
  shadowOffset: {
    width: number;
    height: number;
  };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
};

export type AppTheme = {
  colors: {
    background: {
      app: string;
      canvas: string;
      chrome: string;
      inset: string;
    };
    surface: {
      primary: string;
      secondary: string;
      accent: string;
      accentSoft: string;
      emphasis: string;
    };
    border: {
      subtle: string;
      strong: string;
      emphasis: string;
    };
    text: {
      primary: string;
      secondary: string;
      tertiary: string;
      inverse: string;
      accent: string;
    };
    action: {
      primary: string;
      primaryPressed: string;
      secondary: string;
      secondaryPressed: string;
      chip: string;
      chipPressed: string;
      chipSelected: string;
      chipSelectedPressed: string;
      disabled: string;
      disabledText: string;
    };
    status: {
      info: string;
      success: string;
      warning: string;
      danger: string;
      notification: string;
    };
    decor: {
      heroTop: string;
      heroBottom: string;
      glow: string;
      sparkle: string;
      backdropTop: string;
      backdropBottom: string;
      backdropAura: string;
      backdropMist: string;
      backdropRibbon: string;
      backdropPanel: string;
    };
    mascot: {
      shell: string;
      highlight: string;
      outline: string;
      eye: string;
      cheek: string;
      antenna: string;
      arm: string;
      shadow: string;
    };
    reward: {
      xp: string;
      heart: string;
      gem: string;
      streak: string;
    };
    path: {
      current: string;
      completed: string;
      locked: string;
      connector: string;
    };
  };
  spacing: {
    xxs: number;
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
    xxxl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    pill: number;
    round: number;
  };
  typography: {
    eyebrow: TypographyToken;
    title: TypographyToken;
    sectionTitle: TypographyToken;
    body: TypographyToken;
    bodyStrong: TypographyToken;
    caption: TypographyToken;
    button: TypographyToken;
    chip: TypographyToken;
  };
  shadows: {
    card: ShadowToken;
    floating: ShadowToken;
    pressed: ShadowToken;
  };
  motion: {
    duration: {
      instant: number;
      quick: number;
      standard: number;
      emphasis: number;
      transition: number;
    };
    distance: {
      pressLift: number;
      entrance: number;
      emphasis: number;
    };
    scale: {
      press: number;
      emphasis: number;
    };
  };
  layout: {
    contentMaxWidth: number;
  };
};

const baseFontFamily =
  Platform.select({
    ios: "System",
    android: "sans-serif",
    web: '"Trebuchet MS", "Gill Sans", "Avenir Next", sans-serif',
    default: "System",
  }) ?? "System";

const createShadow = (
  shadowColor: string,
  shadowOpacity: number,
  shadowRadius: number,
  elevation: number,
  height: number
): ShadowToken => ({
  shadowColor,
  shadowOffset: {
    width: 0,
    height,
  },
  shadowOpacity,
  shadowRadius,
  elevation,
});

export const appTheme: AppTheme = {
  colors: {
    background: {
      app: "#EEF2FF",
      canvas: "#FCFCFF",
      chrome: "#F2F0FF",
      inset: "#E8EEFF",
    },
    surface: {
      primary: "#FFFFFF",
      secondary: "#EFF2FF",
      accent: "#DCE5FF",
      accentSoft: "#F4EDFF",
      emphasis: "#23358E",
    },
    border: {
      subtle: "#D7DCF7",
      strong: "#9AA7E9",
      emphasis: "#5A6CE0",
    },
    text: {
      primary: "#17214D",
      secondary: "#4D5688",
      tertiary: "#707AA8",
      inverse: "#F8F9FF",
      accent: "#3347BE",
    },
    action: {
      primary: "#5B5BEA",
      primaryPressed: "#4445C9",
      secondary: "#2C4AB6",
      secondaryPressed: "#223A90",
      chip: "#F9F7FF",
      chipPressed: "#F0EBFF",
      chipSelected: "#3347BE",
      chipSelectedPressed: "#253596",
      disabled: "#D6DCF3",
      disabledText: "#8993BB",
    },
    status: {
      info: "#4C8BFF",
      success: "#2FA572",
      warning: "#D68C23",
      danger: "#D55474",
      notification: "#8B5CF6",
    },
    decor: {
      heroTop: "#6B63FF",
      heroBottom: "#3AA1FF",
      glow: "#D8CCFF",
      sparkle: "#F7F1FF",
      backdropTop: "#312B7F",
      backdropBottom: "#2563EB",
      backdropAura: "#94A8FF",
      backdropMist: "#F6F2FF",
      backdropRibbon: "#DCE6FF",
      backdropPanel: "#F6F2FF",
    },
    mascot: {
      shell: "#FF8A63",
      highlight: "#FFD7AF",
      outline: "#17214D",
      eye: "#121845",
      cheek: "#FFB59F",
      antenna: "#FFC44D",
      arm: "#F26E57",
      shadow: "rgba(23, 33, 77, 0.14)",
    },
    reward: {
      xp: "#F5B642",
      heart: "#F25F83",
      gem: "#47B8FF",
      streak: "#FF8A3D",
    },
    path: {
      current: "#5B5BEA",
      completed: "#2FA572",
      locked: "#CED5EC",
      connector: "rgba(90, 108, 224, 0.22)",
    },
  },
  spacing: {
    xxs: 4,
    xs: 8,
    sm: 12,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
    xxxl: 40,
  },
  radius: {
    sm: 10,
    md: 16,
    lg: 22,
    xl: 30,
    pill: 999,
    round: 999,
  },
  typography: {
    eyebrow: {
      fontFamily: baseFontFamily,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "700",
      letterSpacing: 0.6,
    },
    title: {
      fontFamily: baseFontFamily,
      fontSize: 28,
      lineHeight: 34,
      fontWeight: "700",
      letterSpacing: -0.5,
    },
    sectionTitle: {
      fontFamily: baseFontFamily,
      fontSize: 19,
      lineHeight: 24,
      fontWeight: "700",
    },
    body: {
      fontFamily: baseFontFamily,
      fontSize: 15,
      lineHeight: 22,
      fontWeight: "500",
    },
    bodyStrong: {
      fontFamily: baseFontFamily,
      fontSize: 15,
      lineHeight: 22,
      fontWeight: "700",
    },
    caption: {
      fontFamily: baseFontFamily,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "600",
    },
    button: {
      fontFamily: baseFontFamily,
      fontSize: 16,
      lineHeight: 20,
      fontWeight: "700",
    },
    chip: {
      fontFamily: baseFontFamily,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: "700",
    },
  },
  shadows: {
    card: createShadow("#232B77", 0.12, 14, 4, 6),
    floating: createShadow("#1A2163", 0.18, 22, 8, 10),
    pressed: createShadow("#000000", 0, 0, 0, 0),
  },
  motion: {
    duration: {
      instant: 0,
      quick: 120,
      standard: 180,
      emphasis: 240,
      transition: 220,
    },
    distance: {
      pressLift: 1,
      entrance: 18,
      emphasis: 8,
    },
    scale: {
      press: 0.98,
      emphasis: 1.02,
    },
  },
  layout: {
    contentMaxWidth: 420,
  },
};
