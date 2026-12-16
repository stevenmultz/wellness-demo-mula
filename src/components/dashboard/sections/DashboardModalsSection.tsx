"use client";

import dynamic from "next/dynamic";
import { SwipeableDetailPage } from "@/components/common/SwipeableDetailPage";
import type { QrisInvoiceData } from "@/components/checkout/QrisCheckoutModal";
import type { TrackingPassPlanDTO } from "@/wellness/actions/tracking-pass";
import type { TrackingAccessStatusDTO } from "@/wellness/services/tracking-entitlement";
import type { ActionNotice, EnrollmentItem, ProgramItem, UserProfile } from "../types";

const QrisCheckoutModal = dynamic(
  () => import("@/components/checkout/QrisCheckoutModal").then((m) => m.QrisCheckoutModal),
  { ssr: false }
);
const GrowthAnalyticsView = dynamic(
  () => import("../tabs/GrowthAnalyticsView").then((m) => m.GrowthAnalyticsView),
  { ssr: false }
);
const ProgramDetailView = dynamic(
  () => import("../tabs/ProgramDetailView").then((m) => m.ProgramDetailView),
  { ssr: false }
);
const DeleteAccountModal = dynamic(
  () => import("../DeleteAccountModal").then((m) => m.DeleteAccountModal),
  { ssr: false }
);
const FirstTimeAppTour = dynamic(
  () => import("../FirstTimeAppTour").then((m) => m.FirstTimeAppTour),
  { ssr: false }
);

export function DashboardModalsSection({
  user,
  activeTab,
  myPrograms,
  programById,
  trackingPassPlans,
  resolvedTrackingAccess,
  showFirstTimeTour,
  onFinishFirstTimeTour,
  deleteModalOpen,
  onCloseDeleteModal,
  onAccountDeleted,
  qrisInvoice,
  onCloseQrisInvoice,
  onQrisSuccess,
  showGrowthAnalytics,
  onCloseGrowthAnalytics,
  onOpenRenewalHome,
  detailedProgram,
  isProgramDetailLoading = false,
  enrollingProgramId = null,
  onCloseDetailedProgram,
  onOpenDetailedPlan,
  onEnrollDetailedProgram,
}: {
  user: UserProfile;
  activeTab: "my_plan" |"all_plan" |"my_programs" |"profile";
  myPrograms: EnrollmentItem[];
  programById: Map<string, ProgramItem>;
  trackingPassPlans: TrackingPassPlanDTO[];
  resolvedTrackingAccess: TrackingAccessStatusDTO;
  showFirstTimeTour: boolean;
  onFinishFirstTimeTour: (
    targetTab?: "my_plan" |"all_plan" |"my_programs" |"notifications" |"profile"
  ) => void;
  deleteModalOpen: boolean;
  onCloseDeleteModal: () => void;
  onAccountDeleted: () => void;
  qrisInvoice: QrisInvoiceData | null;
  onCloseQrisInvoice: () => void;
  onQrisSuccess: (targetId: string, wasTrackingPass: boolean, notice: ActionNotice) => void;
  showGrowthAnalytics: boolean;
  onCloseGrowthAnalytics: () => void;
  onOpenRenewalHome: () => void;
  detailedProgram: ProgramItem | null;
  isProgramDetailLoading?: boolean;
  enrollingProgramId?: string | null;
  onCloseDetailedProgram: () => void;
  onOpenDetailedPlan: (programId: string) => void;
  onEnrollDetailedProgram: (programId: string) => void;
}) {
  return (
    <>
      {showFirstTimeTour && (
        <FirstTimeAppTour
          isOpen={showFirstTimeTour}
          userName={user.fullName}
          onFinish={onFinishFirstTimeTour}
        />
      )}

      {deleteModalOpen && (
        <DeleteAccountModal
          isOpen={deleteModalOpen}
          onClose={onCloseDeleteModal}
          onDeleted={onAccountDeleted}
        />
      )}

      {qrisInvoice && (
        <QrisCheckoutModal
          isOpen={!!qrisInvoice}
          invoice={qrisInvoice}
          onClose={onCloseQrisInvoice}
          onSuccess={(targetId) => {
            const wasTrackingPass = qrisInvoice?.itemType === "TRACKING_PASS";
            onQrisSuccess(targetId, wasTrackingPass, {
              type: "success",
              text: "Tracking Pass unlocked! You can now log daily biomarkers.",
            });
          }}
          programLocationType={
            qrisInvoice?.itemType !== "TRACKING_PASS" && qrisInvoice?.programId
              ? programById.get(qrisInvoice.programId)?.locationType
              : undefined
          }
          programVenue={
            qrisInvoice?.itemType !== "TRACKING_PASS" && qrisInvoice?.programId
              ? programById.get(qrisInvoice.programId)?.venueAddress
              : undefined
          }
          programTerms={
            qrisInvoice?.itemType === "TRACKING_PASS"
              ? (() => {
                  const plan = trackingPassPlans.find((p) => p.id === qrisInvoice.programId);
                  return plan?.customTerms
                    ? plan.customTerms
                        .split(/\r?\n/)
                        .map((l) => l.trim())
                        .filter(Boolean)
                    : undefined;
                })()
              : qrisInvoice?.programId
                ? (detailedProgram?.id === qrisInvoice.programId
                    ? detailedProgram.termsList
                    : undefined) ?? programById.get(qrisInvoice.programId)?.termsList
                : undefined
          }
        />
      )}

      {showGrowthAnalytics && (
        <GrowthAnalyticsView
          isOpen={showGrowthAnalytics}
          onClose={onCloseGrowthAnalytics}
          trackingAccess={resolvedTrackingAccess}
          onOpenRenewal={onOpenRenewalHome}
        />
      )}

      {isProgramDetailLoading && !detailedProgram && (
        <SwipeableDetailPage
          onClose={onCloseDetailedProgram}
          role="dialog"
          ariaModal
          ariaLabel="Loading program details"
          style={{ paddingTop: "calc(4.75rem + env(safe-area-inset-top))" }}
          className="fixed inset-0 z-[60] bg-[#FAFAFA] dark:bg-[#08090b] overflow-y-auto px-5 sm:px-8 pb-20"
        >
          <div className="max-w-2xl mx-auto space-y-5 pt-2">
            <div className="h-6 w-20 skeleton-block" />
            <div className="h-56 sm:h-72 w-full skeleton-block" />
            <div className="h-8 w-2/3 skeleton-block" />
            <div className="h-4 w-full skeleton-block" />
            <div className="h-4 w-4/5 skeleton-block" />
            <div className="h-24 w-full skeleton-block" />
          </div>
        </SwipeableDetailPage>
      )}

      {detailedProgram && (
        <ProgramDetailView
          program={detailedProgram}
          hideHeaderAction={activeTab === "all_plan"}
          isEnrolling={enrollingProgramId === detailedProgram.id}
          enrollmentStatus={(() => {
            const enrolled = myPrograms.find((e) => e.programId === detailedProgram.id);
            return enrolled?.status === "ACTIVE" || enrolled?.status === "PENDING"
              ? enrolled.status
              : null;
          })()}
          onClose={onCloseDetailedProgram}
          onOpenPlan={() => onOpenDetailedPlan(detailedProgram.id)}
          onEnroll={() => onEnrollDetailedProgram(detailedProgram.id)}
        />
      )}
    </>
  );
}
