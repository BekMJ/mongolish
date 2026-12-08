import { HabitSummary } from "../../habits/selectors/habitSelectors";
import { MascotIntensity, MascotRole } from "../../../ui/mascot/types";

export type HomeProgressReaction = {
  badge: string;
  body: string;
  intensity: MascotIntensity;
  key: string;
  role: MascotRole;
  title: string;
};

export const selectHomeProgressReaction = ({
  habitSummary,
}: {
  habitSummary: HabitSummary;
}): HomeProgressReaction | null => {
  if (!habitSummary.achievedGoalToday) {
    return null;
  }

  if (habitSummary.streakDays > 0) {
    const isPersonalBest =
      habitSummary.streakDays >= habitSummary.longestStreakDays && habitSummary.streakDays > 1;

    return {
      key: `streak:${habitSummary.dayKey}:${habitSummary.streakDays}:${habitSummary.goalLessonsPerDay}`,
      badge: isPersonalBest ? "Шинэ дээд амжилт" : "Тасралтгүй өдөр",
      title: isPersonalBest
        ? `${habitSummary.streakDays} өдрийн шинэ дээд хэмнэл`
        : `${habitSummary.streakDays} өдөр дараалан зорилгодоо хүрлээ`,
      body: isPersonalBest
        ? "Энэ бол таны хамгийн урт дараалал. Маргааш нэг алхам хийвэл энэ хэмнэл улам баттай үргэлжилнэ."
        : "Өнөөдрийн зорилго биеллээ. Энэ хэмнэлийг хадгалбал сургалтын зам улам тогтвортой урагшилна.",
      intensity: isPersonalBest ? "medium" : "low",
      role: "celebrate",
    };
  }

  return {
    key: `goal:${habitSummary.dayKey}:${habitSummary.goalLessonsPerDay}:${habitSummary.completedLessonsToday}`,
    badge: "Өдрийн зорилго",
    title: "Өнөөдрийн зорилго биеллээ",
    body: "Өнөөдрийн хичээлээ гүйцээлээ. Одоо зам руу орж дараагийн алхмаа тайван харж болно.",
    intensity: "low",
    role: "encourage",
  };
};
