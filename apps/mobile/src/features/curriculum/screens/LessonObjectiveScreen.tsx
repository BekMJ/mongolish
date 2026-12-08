import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { getPlayableCourseForLessonId } from "../content/courseRegistry";
import { CurriculumStackParamList } from "../navigation/CurriculumStack";
import { getLessonById } from "../selectors/curriculumSelectors";
import {
  clearPersistedLessonDraft,
  readPersistedLessonDraft,
} from "../../lesson/storage/lessonDraftStorage";

type Props = NativeStackScreenProps<CurriculumStackParamList, "LessonObjective">;

export function LessonObjectiveScreen({ navigation, route }: Props) {
  const { t } = useTranslation(["curriculum", "lesson"]);
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const activeCourse = getPlayableCourseForLessonId(route.params.lessonId);
  const lesson = getLessonById(route.params.lessonId, activeCourse);
  const [startTapped, setStartTapped] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    if (!lesson) {
      setHasDraft(false);
      return;
    }

    let isActive = true;

    void readPersistedLessonDraft(lesson.id)
      .then((draft) => {
        if (!isActive) {
          return;
        }

        setHasDraft(Boolean(draft));
      })
      .catch(() => {
        if (!isActive) {
          return;
        }

        setHasDraft(false);
      });

    return () => {
      isActive = false;
    };
  }, [lesson]);

  if (!lesson) {
    return (
      <AppScreenShell backdropVariant="lesson" scroll={false} variant="centered">
        <SurfaceCard depth="floating" variant="accent">
          <Text style={styles.errorText} testID="lesson-objective-missing">
            {t("lessonObjective.missingLesson")}
          </Text>
        </SurfaceCard>
      </AppScreenShell>
    );
  }

  const handleResumePress = () => {
    setStartTapped(true);

    if (typeof navigation.navigate === "function") {
      navigation.navigate("LessonSession", { lessonId: lesson.id });
    }
  };

  const handleRestartPress = () => {
    setStartTapped(true);

    void clearPersistedLessonDraft(lesson.id).finally(() => {
      if (typeof navigation.navigate === "function") {
        navigation.navigate("LessonSession", { lessonId: lesson.id });
      }
    });
  };

  return (
    <AppScreenShell
      backdropVariant="lesson"
      contentContainerStyle={styles.screen}
      testID="lesson-objective-screen"
      variant="centered"
    >
      <SurfaceCard depth="floating" style={styles.card}>
        <Text style={styles.eyebrow}>{t("lessonObjective.preLessonLabel")}</Text>
        <Text style={styles.title} testID="lesson-objective-title">
          {t(lesson.titleKey)}
        </Text>
        <Text style={styles.body} testID="lesson-objective-body">
          {t(lesson.objectiveKey)}
        </Text>
        <Text style={styles.passRule}>
          {t("lessonObjective.passRule", {
            accuracy: Math.round(lesson.passRule.minAccuracy * 100),
          })}
        </Text>
        {hasDraft ? (
          <View style={styles.resumeContainer}>
            <Text style={styles.resumeNotice} testID="lesson-objective-resume-note">
              {t("lessonObjective.resumeNotice")}
            </Text>
            <AppButton
              label={t("lessonObjective.resumeCta")}
              onPress={handleResumePress}
              testID="lesson-objective-resume"
            />
            <AppButton
              label={t("lessonObjective.restartCta")}
              onPress={handleRestartPress}
              testID="lesson-objective-restart"
              variant="ghost"
            />
            <Text style={styles.recoveryHint} testID="lesson-objective-recovery-note">
              {t("resume.recoveryHint", { ns: "lesson" })}
            </Text>
          </View>
        ) : (
          <AppButton
            label={t("lessonObjective.startCta")}
            onPress={handleResumePress}
            testID="lesson-objective-start"
          />
        )}
        {startTapped ? (
          <Text style={styles.startedNote} testID="lesson-objective-started-note">
            {t("lessonObjective.startedNotice")}
          </Text>
        ) : null}
      </SurfaceCard>
    </AppScreenShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    screen: {
      justifyContent: "center",
    },
    card: {
      gap: theme.spacing.md,
    },
    eyebrow: {
      color: theme.colors.text.accent,
      textTransform: "uppercase",
      ...theme.typography.eyebrow,
    },
    title: {
      color: theme.colors.text.primary,
      ...theme.typography.title,
    },
    body: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
    passRule: {
      color: theme.colors.text.tertiary,
      ...theme.typography.caption,
    },
    resumeContainer: {
      marginTop: theme.spacing.xs,
      gap: theme.spacing.sm,
    },
    resumeNotice: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    recoveryHint: {
      color: theme.colors.text.tertiary,
      ...theme.typography.caption,
    },
    startedNote: {
      color: theme.colors.text.accent,
      ...theme.typography.caption,
    },
    errorText: {
      color: theme.colors.status.danger,
      ...theme.typography.body,
    },
  });
