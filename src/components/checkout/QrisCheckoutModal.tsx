"use client";

import { useState, useEffect } from "react";
import { SwipeableDetailPage } from "@/components/common/SwipeableDetailPage";
import { HeaderBackButton, formatIdr } from "@/components/dashboard/tabs/shared";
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
  programTerms,
}: QrisCheckoutModalProps) {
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
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [scrolledDown, setScrolledDown] = useState(false);

  useEffect(() => {
    setCurrentInvoice(invoice);
    if (invoice?.attendanceMode) {
      setAttendanceMode(invoice.attendanceMode as "IN_PERSON" | "VIRTUAL");
    }
    setErrorMsg(null);
    setPaidSuccess(false);
    setAgreedToTerms(false);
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
    if (!agreedToTerms) {
      setErrorMsg(
        isId
          ? "Harap setujui Syarat & Ketentuan sebelum konfirmasi pembayaran."
          : "Please agree to the Terms & Conditions before confirming payment."
      );
      return;
    }
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const res = isTrackingPass
        ? await wellnessConfirmTrackingPassQrisPayment(currentInvoice.id, agreedToTerms)
        : await wellnessConfirmQrisPayment(currentInvoice.id, agreedToTerms);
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

  const termsList =
    programTerms && programTerms.length > 0
      ? programTerms
      : isTrackingPass
        ? isId
          ? [
              "Tracking Pass membuka akses penuh pencatatan harian (Sleep, Water, Steps, Nutrition, Extra Workouts) dan analitik 1 tahun.",
              "Masa aktif Tracking Pass baru otomatis terakumulasi ke sisa hari aktif Anda.",
              "Semua biaya pass bersifat final dan tidak dapat dikembalikan setelah aktif.",
              "Setelah masa aktif berakhir, riwayat tetap tersimpan aman dalam mode arsip.",
            ]
          : [
              "Tracking Pass unlocks full daily biomarker logging (Sleep, Water, Steps, Nutrition, Extra Workouts) and 1-year growth analytics.",
              "New Tracking Pass days automatically stack onto any remaining active tracking access without losing existing days.",
              "All digital pass fees are final and non-refundable once access is activated.",
              "After your pass expires, all historical records remain safely viewable in Read-Only Archive mode.",
            ]
        : isId
          ? [
              "Peserta menyatakan dalam kondisi fisik sehat dan siap mengikuti protokol latihan harian.",
              "Seluruh biaya program bersifat final, tidak dapat dikembalikan, dan tidak dapat dipindahtangankan setelah terkonfirmasi.",
              "Seluruh materi video, panduan nutrisi, dan komunitas hanya untuk penggunaan pribadi member terdaftar.",
              "Catatan progres harian mengikuti batas waktu reset pukul 23:59 WIB.",
            ]
          : [
              "Participants confirm they are in good physical health and medically cleared to engage in daily movement protocols.",
              "All program tuition fees are final, non-refundable, and non-transferable once enrollment is confirmed.",
              "All video routines, nutrition protocols, and community materials are strictly for personal use by enrolled members.",
              "Daily progress logs and checklists must be completed before the 23:59 WIB daily cutoff time.",
            ];

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const next = e.currentTarget.scrollTop > 10;
    setScrolledDown((prev) => (prev === next ? prev : next));
  };

  return (
    <SwipeableDetailPage
      onClose={onClose}
      onScroll={handleScroll}
      role="dialog"
      ariaModal
      ariaLabel={isId ? "Pembayaran QRIS" : "QRIS Checkout"}
      style={{ paddingTop: "calc(4.75rem + env(safe-area-inset-top))" }}
      className="profile-detail-scope fixed inset-0 z-[60] bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-950 dark:text-zinc-100 flex flex-col overflow-y-auto"
    >
      {({ close }) => (
        <div className="min-h-full flex flex-col">
          <div
            aria-hidden="true"
            style={{ height: "calc(4.5rem + env(safe-area-inset-top))" }}
            className={`fixed top-0 inset-x-0 z-[65] pointer-events-none transition-colors duration-200 ${
              scrolledDown
                ? "bg-[#FAFAFA]/95 dark:bg-[#08090b]/95 backdrop-blur-md"
                : "bg-transparent"
            }`}
          />

          <div className="max-w-xl mx-auto w-full px-5 sm:px-8 pt-1 pb-8 flex-1 space-y-5">
            {/* Top Bar: Back + Payment Timer */}
            <div className="flex items-center justify-between gap-3">
              <HeaderBackButton onClick={close} />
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
              <span className="eyebrow-label text-zinc-500 dark:text-zinc-400 block">
                {isTrackingPass
                  ? isId
                    ? "Pembayaran Tracking Pass"
                    : "Tracking Pass Settlement"
                  : isId
                    ? "Pembayaran Coaching"
                    : "Coaching Checkout"}
              </span>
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

            {/* Terms & Conditions + Mandatory Checkbox */}
            {!paidSuccess && (
              <section className="bg-white dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="eyebrow-label text-zinc-500 dark:text-zinc-400">
                    {isId ? "Syarat & Ketentuan" : "Terms & Conditions"} ({termsList.length})
                  </span>
                  <span className="text-[10px] font-mono uppercase text-zinc-400">
                    {isId ? "Wajib" : "Required"}
                  </span>
                </div>

                <ol className="max-h-36 overflow-y-auto pr-1 space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300 list-decimal list-inside leading-relaxed">
                  {termsList.map((term, idx) => (
                    <li key={idx}>{term}</li>
                  ))}
                </ol>

                <label className="pt-3 border-t border-zinc-200/70 dark:border-white/10 flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(e) => {
                      setAgreedToTerms(e.target.checked);
                      if (e.target.checked && errorMsg) setErrorMsg(null);
                    }}
                    className="mt-0.5 w-4 h-4 accent-zinc-950 dark:accent-white shrink-0"
                  />
                  <span className="text-xs text-zinc-700 dark:text-zinc-200 leading-snug">
                    {isId ? (
                      <>
                        Saya telah membaca dan menyetujui{" "}
                        <strong className="font-semibold text-zinc-950 dark:text-white">
                          Syarat &amp; Ketentuan Program
                        </strong>{" "}
                        di atas.
                      </>
                    ) : (
                      <>
                        I have read, understood, and agree to the{" "}
                        <strong className="font-semibold text-zinc-950 dark:text-white">
                          Program Terms &amp; Conditions
                        </strong>{" "}
                        above.
                      </>
                    )}
                  </span>
                </label>
              </section>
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

          {/* Sticky Bottom Confirm Bar */}
          {!paidSuccess && (
            <footer
              style={{ paddingBottom: "calc(0.875rem + env(safe-area-inset-bottom))" }}
              className="sticky bottom-0 z-[70] mt-auto w-full bg-[#FAFAFA]/95 dark:bg-[#08090b]/95 backdrop-blur-md border-t border-zinc-200/80 dark:border-white/10 px-5 sm:px-8 pt-3"
            >
              <div className="max-w-xl mx-auto">
                <button
                  type="button"
                  onClick={handleVerifyPayment}
                  disabled={isProcessing || isExpired}
                  className="w-full h-11 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isId ? "Memverifikasi..." : "Confirming Payment..."}</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {isId ? "Konfirmasi Pembayaran QRIS" : "Confirm QRIS Payment"}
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
