"use client";

import { useState, useEffect } from "react";
import { SwipeableDetailPage } from "@/components/common/SwipeableDetailPage";
import { formatIdr } from "@/components/dashboard/tabs/shared";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { wellnessConfirmQrisPayment, wellnessEnrollProgram } from "@/wellness/actions/account";
import {
  wellnessConfirmTrackingPassQrisPayment,
  wellnessCreateTrackingPassCheckout,
} from "@/wellness/actions/tracking-pass";
import { safeHttpUrl } from "@/wellness/utils/url-safety";
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  RefreshCw,
  MapPin,
  Video,
} from "lucide-react";

export interface QrisInvoiceData {
  id: string;
  itemType?: "PROGRAM_ENROLLMENT" | "TRACKING_PASS";
  programId: string;
  programTitle: string;
  durationDays?: number;
  price: number;
  status: string;
  attendanceMode?: string;
  paymentReference: string | null;
  qrStringOrUrl?: string | null;
  invoiceExpiresAt: Date | string | null;
  locationType?: string | null;
  venueAddress?: string | null;
}

interface QrisCheckoutModalProps {
  isOpen: boolean;
  invoice: QrisInvoiceData | null;
  onClose: () => void;
  onSuccess: (programId: string) => void;
  programLocationType?: string | null;
  programVenue?: string | null;
  programTerms?: string[];
}

export function QrisCheckoutModal({
  isOpen,
  invoice,
  onClose,
  onSuccess,
  programLocationType,
  programVenue,
  programTerms: _programTerms,
}: QrisCheckoutModalProps) {
  void _programTerms;
  const { locale } = useLocale();
  const isId = locale === "id";

  const [currentInvoice, setCurrentInvoice] = useState<QrisInvoiceData | null>(invoice);
  const [attendanceMode, setAttendanceMode] = useState<"IN_PERSON" | "VIRTUAL">(
    (invoice?.attendanceMode as "IN_PERSON" | "VIRTUAL") || "VIRTUAL"
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(900);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [paidSuccess, setPaidSuccess] = useState(false);

  useEffect(() => {
    setCurrentInvoice(invoice);
    if (invoice?.attendanceMode) {
      setAttendanceMode(invoice.attendanceMode as "IN_PERSON" | "VIRTUAL");
    }
    setErrorMsg(null);
    setPaidSuccess(false);
  }, [invoice]);

  useEffect(() => {
    if (!isOpen || !currentInvoice) return;

    const updateTimer = () => {
      if (!currentInvoice.invoiceExpiresAt) {
        setSecondsLeft(900);
        return;
      }
      const expiry = new Date(currentInvoice.invoiceExpiresAt).getTime();
      const diff = Math.max(0, Math.floor((expiry - Date.now()) / 1000));
      setSecondsLeft(diff);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [isOpen, currentInvoice]);

  if (!isOpen || !currentInvoice) return null;

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  const isExpired = secondsLeft <= 0;
  const isTrackingPass = currentInvoice.itemType === "TRACKING_PASS";

  const handleModeChange = async (newMode: "IN_PERSON" | "VIRTUAL") => {
    if (isTrackingPass) return;
    setAttendanceMode(newMode);
    setIsRefreshing(true);
    setErrorMsg(null);
    try {
      const res = await wellnessEnrollProgram(currentInvoice.programId, newMode);
      if (res.success && res.data) {
        setCurrentInvoice(res.data);
      } else {
        setErrorMsg(res.message || "Could not update attendance preference.");
      }
    } catch {
      setErrorMsg("Unable to update attendance preference. Please try again.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleVerifyPayment = async () => {
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const res = isTrackingPass
        ? await wellnessConfirmTrackingPassQrisPayment(currentInvoice.id, true)
        : await wellnessConfirmQrisPayment(currentInvoice.id, true);
      if (res.success) {
        setPaidSuccess(true);
        setTimeout(() => {
          onSuccess(currentInvoice.programId);
        }, 900);
      } else {
        setErrorMsg(res.message || "Payment verification failed.");
      }
    } catch {
      setErrorMsg("Unable to verify payment. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRegenerateQris = async () => {
    setIsRefreshing(true);
    setErrorMsg(null);
    try {
      if (isTrackingPass) {
        const res = await wellnessCreateTrackingPassCheckout(currentInvoice.programId);
        if (res.success && res.data) {
          setCurrentInvoice({
            id: res.data.id,
            itemType: "TRACKING_PASS",
            programId: res.data.planId,
            programTitle: res.data.planName,
            durationDays: res.data.durationDays,
            price: res.data.price,
            status: res.data.status,
            paymentReference: res.data.paymentReference,
            qrStringOrUrl: res.data.qrStringOrUrl,
            invoiceExpiresAt: res.data.invoiceExpiresAt,
          });
        } else {
          setErrorMsg(res.message || "Could not refresh QRIS code.");
        }
      } else {
        const res = await wellnessEnrollProgram(currentInvoice.programId, attendanceMode);
        if (res.success && res.data) {
          setCurrentInvoice(res.data);
        } else {
          setErrorMsg(res.message || "Could not refresh QRIS code.");
        }
      }
    } catch {
      setErrorMsg("Unable to refresh QRIS code. Please try again.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const isHybridProgram =
    !isTrackingPass &&
    (programLocationType === "HYBRID" || currentInvoice.locationType === "HYBRID");

  return (
    <SwipeableDetailPage
      onClose={onClose}
      role="dialog"
      ariaModal
      ariaLabel={isId ? "Pembayaran QRIS" : "QRIS Checkout"}
      style={{ paddingTop: "calc(4.5rem + env(safe-area-inset-top))" }}
      className="profile-detail-scope fixed inset-0 z-[60] bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-950 dark:text-zinc-100 flex flex-col overflow-y-auto"
    >
      {({ close }) => (
        <div className="min-h-full flex flex-col">

          <div className="max-w-xl mx-auto w-full px-5 sm:px-8 pt-1 pb-8 flex-1 space-y-5">
            {/* Payment Timer */}
            <div className="flex items-center justify-between gap-3">
              <span className="eyebrow-label text-zinc-500 dark:text-zinc-400">
                {isTrackingPass
                  ? isId
                    ? "Pembayaran Tracking Pass"
                    : "Tracking Pass Settlement"
                  : isId
                    ? "Pembayaran Coaching"
                    : "Coaching Checkout"}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-mono font-semibold ${
                  isExpired
                    ? "text-red-600 dark:text-red-400"
                    : "text-zinc-700 dark:text-zinc-300"
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{isExpired ? "EXPIRED" : formattedTime}</span>
              </span>
            </div>

            <div className="space-y-1">
              <h1 className="page-title text-zinc-950 dark:text-white">
                {currentInvoice.programTitle}
              </h1>
              {currentInvoice.paymentReference && (
                <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                  Ref: {currentInvoice.paymentReference}
                </p>
              )}
            </div>

            {/* Total Payment Summary */}
            <section className="bg-white dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 p-4 sm:p-5 space-y-4">
              {isHybridProgram && (
                <div className="space-y-2 pb-4 border-b border-zinc-200/70 dark:border-white/10">
                  <span className="eyebrow-label text-zinc-500 dark:text-zinc-400 block">
                    {isId ? "Mode Kehadiran" : "Attendance Modality"}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleModeChange("IN_PERSON")}
                      className={`h-10 px-3 border text-xs font-geometric font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        attendanceMode === "IN_PERSON"
                          ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-zinc-950 dark:border-white"
                          : "bg-transparent text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/15"
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>In-Studio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModeChange("VIRTUAL")}
                      className={`h-10 px-3 border text-xs font-geometric font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        attendanceMode === "VIRTUAL"
                          ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-zinc-950 dark:border-white"
                          : "bg-transparent text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/15"
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Virtual</span>
                    </button>
                  </div>
                  {(programVenue || currentInvoice.venueAddress) && attendanceMode === "IN_PERSON" && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {programVenue || currentInvoice.venueAddress}
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-baseline justify-between gap-4">
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {isId ? "Total Pembayaran" : "Total Payment"}
                </span>
                <span className="text-2xl font-geometric font-semibold text-zinc-950 dark:text-white tabular-nums">
                  {formatIdr(currentInvoice.price)}
                </span>
              </div>
            </section>

            {/* QRIS Code */}
            <section className="bg-white dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 p-5 flex flex-col items-center gap-3">
              <div className="relative w-44 h-44 bg-white p-3 flex flex-col items-center justify-center border border-zinc-200">
                {safeHttpUrl(currentInvoice.qrStringOrUrl) ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={safeHttpUrl(currentInvoice.qrStringOrUrl)!}
                    alt="QRIS Payment Code"
                    className={`w-full h-full object-contain ${isExpired ? "opacity-20 blur-[2px]" : ""}`}
                  />
                ) : (
                  <svg
                    viewBox="0 0 100 100"
                    className={`w-full h-full text-zinc-900 ${isExpired ? "opacity-20 blur-[2px]" : ""}`}
                    fill="currentColor"
                  >
                    <rect x="6" y="6" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="4" />
                    <rect x="13" y="13" width="10" height="10" />
                    <rect x="70" y="6" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="4" />
                    <rect x="77" y="13" width="10" height="10" />
                    <rect x="6" y="70" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="4" />
                    <rect x="13" y="77" width="10" height="10" />
                    <rect x="38" y="8" width="6" height="6" />
                    <rect x="50" y="8" width="10" height="6" />
                    <rect x="38" y="20" width="14" height="6" />
                    <rect x="58" y="20" width="6" height="10" />
                    <rect x="8" y="38" width="10" height="6" />
                    <rect x="24" y="38" width="6" height="14" />
                    <rect x="38" y="38" width="12" height="12" />
                    <rect x="56" y="38" width="8" height="6" />
                    <rect x="72" y="38" width="12" height="6" />
                    <rect x="88" y="38" width="6" height="16" />
                    <rect x="8" y="54" width="6" height="10" />
                    <rect x="20" y="58" width="10" height="6" />
                    <rect x="38" y="58" width="6" height="12" />
                    <rect x="50" y="54" width="14" height="8" />
                    <rect x="70" y="54" width="10" height="10" />
                    <rect x="38" y="76" width="16" height="6" />
                    <rect x="60" y="76" width="12" height="6" />
                    <rect x="78" y="70" width="16" height="12" />
                    <rect x="38" y="86" width="8" height="8" />
                    <rect x="52" y="86" width="18" height="8" />
                    <rect x="76" y="86" width="18" height="8" />
                  </svg>
                )}

                {isExpired && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 backdrop-blur-xs p-3 text-center">
                    <p className="text-xs text-white font-medium mb-2">
                      {isId ? "QR Kedaluwarsa" : "QR Code Expired"}
                    </p>
                    <button
                      type="button"
                      onClick={handleRegenerateQris}
                      disabled={isRefreshing}
                      className="px-3 py-1.5 bg-white text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                      <span>{isId ? "Perbarui QRIS" : "Refresh QRIS"}</span>
                    </button>
                  </div>
                )}
              </div>
              <p className="text-xs text-center text-zinc-500 dark:text-zinc-400">
                {isId
                  ? "Scan dengan aplikasi mobile banking atau e-wallet Anda."
                  : "Scan with any mobile banking or e-wallet app to pay."}
              </p>
            </section>

            {errorMsg && (
              <div className="p-3.5 bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {paidSuccess && (
              <div className="p-4 bg-zinc-950/5 dark:bg-white/10 border border-zinc-300 dark:border-white/20 text-xs text-zinc-950 dark:text-white flex items-center justify-center gap-2 font-medium font-mono">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {isTrackingPass
                    ? isId
                      ? "Pembayaran berhasil! Membuka Tracking Pass..."
                      : "Payment confirmed! Unlocking your Tracking Pass..."
                    : isId
                      ? "Pembayaran berhasil! Membuka program..."
                      : "Payment confirmed! Opening your program..."}
                </span>
              </div>
            )}
          </div>

          {/* Sticky Bottom Back (1/3) + Confirm (2/3) Bar */}
          {!paidSuccess && (
            <footer
              style={{ paddingBottom: "calc(0.875rem + env(safe-area-inset-bottom))" }}
              className="sticky bottom-0 z-[70] mt-auto w-full bg-[#FAFAFA]/95 dark:bg-[#08090b]/95 backdrop-blur-md border-t border-zinc-200/80 dark:border-white/10 px-5 sm:px-8 pt-3"
            >
              <div className="max-w-xl mx-auto flex items-center gap-3">
                <button
                  type="button"
                  onClick={close}
                  className="w-1/3 h-11 border border-zinc-300 dark:border-white/20 text-zinc-950 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 text-xs font-semibold uppercase tracking-wider flex items-center justify-center active:scale-[0.98] transition cursor-pointer"
                >
                  {isId ? "Kembali" : "Back"}
                </button>
                <button
                  type="button"
                  onClick={handleVerifyPayment}
                  disabled={isProcessing || isExpired}
                  className="w-2/3 h-11 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isId ? "Memverifikasi..." : "Confirming..."}</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {isId ? "Konfirmasi Pembayaran" : "Confirm Payment"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </footer>
          )}
        </div>
      )}
    </SwipeableDetailPage>
  );
}
