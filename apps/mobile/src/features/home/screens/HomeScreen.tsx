import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ScrollView, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { HomeBackdrop } from "../components/HomeBackdrop";
import { HomeDestinationRail } from "../components/HomeDestinationRail";
import { HomeHeroCard } from "../components/HomeHeroCard";
import { HomePracticeLoopCard } from "../components/HomePracticeLoopCard";
import { HomeResourceBar } from "../components/HomeResourceBar";
import { HomeSectionStack } from "../components/HomeSectionStack";
import { useHomeDashboard } from "../hooks/useHomeDashboard";

type Props = NativeStackScreenProps<RootStackParamList, "home">;

export function HomeScreen({ navigation }: Props) {
  const { t } = useTranslation(["curriculum", "onboarding"]);
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const {
    coachGuidance,
    goalSavingValue,
    habitPreferences,
    habitSummary,
    isGuest,
    learningDirectionId,
    nextStep,
    onSelectGoal,
    onSelectReminderTime,
    onToggleReminder,
    practiceCategories,
    progressSummary,
    progressReaction = null,
    rewardSummary = {
      xp: progressSummary.totalXp,
      hearts: 5,
      maxHearts: 5,
      gems: 0,
      streakDays: habitSummary.streakDays,
    },
    recommendations,
    reminderPermissionState,
    reminderSavingField,
    selectedGoalValue,
    sessionMeta,
    syncStatus = null,
    syncStatusCopy = null,
    syncRetryInFlight = false,
    todayPlan,
    onRetrySync,
  } = useHomeDashboard();
  const topRecommendation = recommendations[0];
  const learningDirectionLabel = t(
    learningDirectionId === "en_to_mn"
      ? "direction.options.enToMn.title"
      : "direction.options.mnToEn.title",
    { ns: "onboarding" }
  );

  const nextStepTitle = nextStep.titleKey
    ? t(nextStep.titleKey, { ns: "curriculum" })
    : nextStep.titleFallback;
  const sessionModeLabel = isGuest ? "Зочин горим идэвхтэй" : "Бүртгэлтэй хэрэглэгч";
  const openCurriculumLesson = (lessonId: string | null) => {
    if (lessonId) {
      navigation.navigate("curriculum", {
        screen: "LessonObjective",
        params: {
          lessonId,
        },
      });
      return;
    }

    navigation.navigate("curriculum");
  };

  const destinationItems = [
    {
      detail: "Нээлттэй бүх хичээлийг тоймоор харах",
      label: "Сургалтын зам",
      onPress: () => navigation.navigate("curriculum"),
      testID: "home-destination-curriculum",
      tone: "neutral" as const,
    },
    {
      detail: nextStepTitle,
      label: "Шууд хичээл",
      onPress: () => openCurriculumLesson(nextStep.lessonId),
      testID: "home-destination-next-step",
      tone: "accent" as const,
    },
  ];

  if (topRecommendation && topRecommendation.lessonId !== nextStep.lessonId) {
    destinationItems.push({
      detail: t(topRecommendation.titleKey, { ns: "curriculum" }),
      label: "Санал болгосон",
      onPress: () => openCurriculumLesson(topRecommendation.lessonId),
      testID: "home-destination-recommendation",
      tone: "neutral" as const,
    });
  }

  return (
    <HomeBackdrop>
      <ScrollView
        alwaysBounceVertical={false}
        bounces={false}
        contentContainerStyle={styles.screenContent}
        contentInsetAdjustmentBehavior="automatic"
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        style={styles.screen}
        testID="home-scroll-view"
      >
        <HomeResourceBar rewardSummary={rewardSummary} />
        <HomeHeroCard
          coachGuidance={coachGuidance}
          isGuest={isGuest}
          learningDirectionLabel={learningDirectionLabel}
          nextStep={nextStep}
          nextStepTitle={nextStepTitle}
          onPressAuth={() => navigation.navigate("auth")}
          onPressNextStep={() => openCurriculumLesson(nextStep.lessonId)}
          progressSummary={progressSummary}
          sessionModeLabel={sessionModeLabel}
        />
        <HomePracticeLoopCard
          categories={practiceCategories}
          onPressLesson={openCurriculumLesson}
          onPressPractice={openCurriculumLesson}
          todayPlan={todayPlan}
        />
        <HomeDestinationRail items={destinationItems} />
        <HomeSectionStack
          goalSavingValue={goalSavingValue}
          habitPreferences={habitPreferences}
          habitSummary={habitSummary}
          onSelectGoal={onSelectGoal}
          onPressAccountSettings={() => navigation.navigate("account")}
          onPressRecommendation={(lessonId) => openCurriculumLesson(lessonId)}
          onSelectReminderTime={onSelectReminderTime}
          onToggleReminder={onToggleReminder}
          progressReaction={progressReaction}
          recommendations={recommendations}
          reminderPermissionState={reminderPermissionState}
          reminderSavingField={reminderSavingField}
          selectedGoalValue={selectedGoalValue}
          sessionMeta={sessionMeta}
          sessionModeLabel={sessionModeLabel}
          syncStatus={syncStatus}
          syncStatusCopy={syncStatusCopy}
          syncRetryInFlight={syncRetryInFlight}
          onRetrySync={onRetrySync}
        />
      </ScrollView>
    </HomeBackdrop>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: "transparent",
    },
    screenContent: {
      alignSelf: "center",
      width: "100%",
      maxWidth: theme.layout.contentMaxWidth,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.xxxl,
      gap: theme.spacing.xl,
    },
  });
