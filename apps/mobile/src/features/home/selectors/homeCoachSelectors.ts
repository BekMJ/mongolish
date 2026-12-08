import { HabitSummary } from "../../habits/selectors/habitSelectors";
import { MascotIntensity, MascotRole } from "../../../ui/mascot/types";
import { HomeNextStep } from "./homeNextStepSelectors";

export type HomeCoachGuidance = {
  body: string;
  eyebrow: string;
  intensity: MascotIntensity;
  role: MascotRole;
  title: string;
};

export const selectHomeCoachGuidance = ({
  habitSummary,
  isGuest,
  nextStep,
}: {
  habitSummary: HabitSummary;
  isGuest: boolean;
  nextStep: HomeNextStep;
}): HomeCoachGuidance => {
  if (nextStep.source === "placement-start") {
    return {
      eyebrow: "Танд тохирсон эхлэл",
      title: "Энэ шатаас эхэлбэл зам илүү ойлгомжтой нээгдэнэ",
      body: isGuest
        ? "Таны хариултад тулгуурлаад яг энэ хичээлээс эхлэхийг санал болгож байна. Эндээс эхэлбэл дараагийн алхмууд илүү зөв дарааллаар нээгдэнэ."
        : "Таны түвшинд тааруулсан энэ эхлэлээр орвол замыг алгасалгүй, илүү оновчтой үргэлжлүүлнэ.",
      intensity: "medium",
      role: "guide",
    };
  }

  if (habitSummary.achievedGoalToday) {
    return {
      eyebrow: "Өдрийн хэмнэл",
      title: "Өнөөдрийн зорилго биелсэн, одоо урсгалаа хадгал",
      body:
        nextStep.source === "completed-path"
          ? "Өнөөдрийн зорилгодоо хүрсэн байна. Одоо давтлага эсвэл замаа нэг тойроод ахицаа тогтвортой байлгаарай."
          : "Зорилгоо биелүүлсэн ч дараагийн алхмаа хийвэл өнөөдрийн ахиц улам баттай үлдэнэ.",
      intensity: "low",
      role: "encourage",
    };
  }

  if (habitSummary.remainingLessonsToday > 0) {
    return {
      eyebrow: "Өдрийн зорилго",
      title: `Өнөөдрийн зорилгод ${habitSummary.remainingLessonsToday} хичээл дутуу байна`,
      body:
        nextStep.source === "completed-path"
          ? "Шинэ хичээл нээгдээгүй байсан ч замаа хараад давтлагаа сонговол өнөөдрийн хэмнэлээ хадгална."
          : "Одоо энэ алхмыг хийвэл өнөөдрийн зорилгодоо ойртож, хэмнэлээ алдахгүй үргэлжлүүлнэ.",
      intensity: "medium",
      role: "guide",
    };
  }

  if (nextStep.source === "recommendation") {
    return {
      eyebrow: "Санал болгосон алхам",
      title: "Одоо энэ хичээл хамгийн их хэрэг болно",
      body: "Таны сүүлийн ахиц, зорилго, алдааны хэв маягт нийцсэн хичээлийг түрүүлж санал болгож байна.",
      intensity: "medium",
      role: "encourage",
    };
  }

  if (nextStep.source === "completed-path") {
    return {
      eyebrow: "Давтлага үргэлжилнэ",
      title: "Шинэ хичээл түр алга, ахицаа тогтвортой хадгал",
      body: "Зам руугаа орж давтлага эсвэл санал болгосон хэсгээс үргэлжлүүлбэл сурсан зүйл тань хурдан мартагдахгүй.",
      intensity: "low",
      role: "guide",
    };
  }

  return {
    eyebrow: "Дараагийн алхам",
    title: "Одоо хийх хамгийн зөв алхам чинь бэлэн байна",
    body: isGuest
      ? "Энэ хичээлээ эхлүүлбэл сургалтын зам тань илүү тодорхой нээгдэж, ахиц шууд үргэлжилнэ."
      : "Энэ алхмаас үргэлжлүүлбэл өмнөх ахицтайгаа тасралтгүй холбогдож, зам дээрээ хэвээр үлдэнэ.",
    intensity: "medium",
    role: "guide",
  };
};
