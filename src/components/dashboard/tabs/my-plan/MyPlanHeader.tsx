"use client";

import { useLocale } from "@/wellness/i18n/LocaleContext";
import {
  BrandWordmark,
  FloatingHeader,
  HeaderBackButton,
  HeaderNotificationButton,
  type HeaderProfileMenuActions,
} from "../shared";
import type { PlanOption } from "./myPlanUtils";

export type MyPlanSubView = "intro" | "all" | "ongoing" | "upcoming" | "done" | "detail";

export function MyPlanHeader({
  visible,
  overlay = false,
  mode = "detail",
  plans: _plans,
  selectedProgramId: _selectedProgramId,
  avatarUrl: _avatarUrl,
  userName: _userName,
  userEmail: _userEmail,
  onSelect: _onSelect,
  onBackToIntro,
  onBackToIndex: _onBackToIndex,
  onExplore: _onExplore,
  onOpenProfile: _onOpenProfile,
  profileMenuActions: _profileMenuActions,
}: {
  visible: boolean;
  overlay?: boolean;
  mode?: MyPlanSubView | "empty" | "home";
  plans: PlanOption[];
  selectedProgramId: string;
  avatarUrl?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  onSelect: (programId: string) => void;
  onBackToIntro?: () => void;
  onBackToIndex?: () => void;
  onExplore: () => void;
  onOpenProfile?: () => void;
  profileMenuActions?: HeaderProfileMenuActions;
}) {
  const { t } = useLocale();
  const isListSubPage =
    mode === "all" ||
    mode === "ongoing" ||
    mode === "upcoming" ||
    mode === "done" ||
    mode === "detail";

  return (
    <FloatingHeader visible={visible} transparent={overlay}>
      {isListSubPage && onBackToIntro ? (
        <HeaderBackButton
          onClick={onBackToIntro}
          ariaLabel={t.common.back}
        />
      ) : (
        <BrandWordmark light={overlay} />
      )}

      <HeaderNotificationButton light={overlay} />
    </FloatingHeader>
  );
}
