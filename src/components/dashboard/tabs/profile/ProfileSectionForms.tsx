"use client";

import { useState, type RefObject } from "react";
import {
  Bell,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Globe,
  LifeBuoy,
  Loader2,
  Lock,
  Mail,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { LocaleToggle } from "@/components/common/LocaleToggle";
import { SwipeableDetailPage } from "@/components/common/SwipeableDetailPage";
import { useTheme } from "@/components/theme/ThemeProvider";
import { wellnessChangePassword } from "@/wellness/actions/account";
import { BRAND, buildConciergeWhatsAppUrl } from "@/wellness/brand";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { GENDER_OPTIONS } from "@/wellness/validators/auth";
import { formatDateWib } from "../shared";
import { InboxAndHistorySection, NotificationPrefs } from "./NotificationPrefs";

export type Msg = { type: "success" | "error"; text: string } | null;
export type ProfileView =
  | "basic"
  | "preferences"
  | "contact"
  | "emergency"
  | "security"
  | "notifications"
  | "inbox_history"
  | "privacy"
  | "account";

export interface ProfileFormState {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  occupation: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
}

export interface PasswordFormState {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const surfaceCardCls =
  "bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10";
const inputCls =
  "w-full h-11 sm:h-12 min-w-0 max-w-full box-border px-3.5 bg-white/95 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/15 text-xs sm:text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none focus:border-zinc-950 dark:focus:border-white transition";
const labelSpanCls =
  "block eyebrow-label text-[var(--ink-muted)] mb-1.5";
const backButtonCls =
  "h-12 px-6 bg-[#ECECEA] dark:bg-white/10 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200/80 dark:hover:bg-white/15 text-xs font-semibold inline-flex items-center justify-center active:scale-[0.99] disabled:opacity-50 transition cursor-pointer";

export function Banner({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <p
      role={msg.type === "error" ? "alert" : "status"}
      className={`text-xs px-4 py-3 border font-mono ${
        msg.type === "error"
          ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-300 dark:border-red-900/40"
          : "bg-zinc-900/5 text-zinc-900 border-zinc-300 dark:bg-white/10 dark:text-zinc-100 dark:border-white/20"
      }`}
    >
      {msg.text}
    </p>
  );
}

interface ProfileSectionViewProps {
  view: ProfileView;
  onBack: () => void;
  user: {
    email: string;
    status: string;
    createdAt: Date | string;
  };
  avatarUrl: string | null;
  avatarBusy: boolean;
  fileRef: RefObject<HTMLInputElement>;
  onPickAvatar: (file: File | undefined) => void;
  onRemoveAvatar: () => void;
  form: ProfileFormState;
  setForm: React.Dispatch<React.SetStateAction<ProfileFormState>>;
  saving: boolean;
  setSaving: React.Dispatch<React.SetStateAction<boolean>>;
  saveProfile: () => Promise<void>;
  pw: PasswordFormState;
  setPw: React.Dispatch<React.SetStateAction<PasswordFormState>>;
  msg: Msg;
  setMsg: React.Dispatch<React.SetStateAction<Msg>>;
  handleExportData: () => void;
  handleClearCache: () => Promise<void>;
  onDeleteAccount: () => void;
  push: {
    status: string;
    busy: boolean;
    error: string | null;
    notice: string | null;
    unsupportedReason: string | null;
    enable: () => void;
    disable: () => void;
  };
}

export function ProfileSectionView({
  view,
  onBack,
  user,
  avatarUrl,
  avatarBusy,
  fileRef,
  onPickAvatar,
  onRemoveAvatar,
  form,
  setForm,
  saving,
  setSaving,
  saveProfile,
  pw,
  setPw,
  msg,
  setMsg,
  handleExportData,
  handleClearCache,
  onDeleteAccount,
  push,
}: ProfileSectionViewProps) {
  const { locale, t } = useLocale();
  const { theme, setTheme } = useTheme();
  const isId = locale === "id";
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const isPushOn = push.status === "on";
  const pushFeedback = push.error || push.notice || push.unsupportedReason;

  const localizedTitles: Record<ProfileView, string> = {
    basic: isId ? "Ubah Profil" : "Edit Profile",
    preferences: isId ? "Preferensi" : "Preferences",
    contact: t.profile.contactTitle,
    emergency: t.profile.emergencyTitle,
    security: t.profile.securityTitle,
    notifications: t.profile.notificationsTitle,
    inbox_history: isId ? "Riwayat" : "History",
    privacy: isId ? "Akun" : "Account",
    account: isId ? "Akun" : "Account",
  };
  const localizedSubtitles: Record<ProfileView, string> = {
    basic: isId
      ? "Kelola foto profil, data diri, informasi kontak, dan kontak darurat Anda."
      : "Manage your profile picture, personal details, contact info, and emergency contact.",
    preferences: isId
      ? "Atur bahasa aplikasi, tema tampilan, dan notifikasi push."
      : "Choose your app language, appearance theme, and push notifications.",
    contact: t.profile.contactSubtitle,
    emergency: t.profile.emergencySubtitle,
    security: t.profile.securitySubtitle,
    notifications: t.profile.notificationsSubtitle,
    inbox_history: isId
      ? "Lihat kotak masuk notifikasi dan riwayat pembayaran Anda."
      : "Review your notification inbox and payment transaction history.",
    privacy: isId
      ? "Ringkasan akun, kata sandi, ekspor data, bantuan, dan penghapusan akun."
      : "Account overview, password, data export, support, and account deletion.",
    account: isId
      ? "Ringkasan akun, kata sandi, ekspor data, bantuan, dan penghapusan akun."
      : "Account overview, password, data export, support, and account deletion.",
  };

  const isAccountView = view === "account" || view === "privacy";
  const hasOwnSubmitBar = view === "basic" || view === "security";

  return (
    <SwipeableDetailPage
      key={view}
      onClose={onBack}
      className="profile-detail-scope max-w-2xl w-full mx-auto space-y-6 pt-2 pb-12"
    >
      {({ close }) => (
        <>
          <div className="space-y-1.5 pb-4 border-b border-zinc-200/80 dark:border-white/10">
            <span className="eyebrow-label text-[var(--ink-muted)] block">
              {t.profile.accountSettings}
            </span>
            <h1 className="section-title text-zinc-950 dark:text-white">
              {localizedTitles[view]}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
              {localizedSubtitles[view]}
            </p>
          </div>

          <Banner msg={msg} />

          <div className="space-y-5">
            {view === "preferences" && (
              <div className="space-y-3">
                <div className={`${surfaceCardCls} divide-y divide-zinc-200/60 dark:divide-white/10 overflow-hidden`}>
                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Globe className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                      <span className="text-sm font-geometric font-medium text-zinc-950 dark:text-white">
                        {t.common.languageLabel}
                      </span>
                    </div>
                    <LocaleToggle variant="pill" confirmReload className="shrink-0" />
                  </div>

                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {theme === "dark" ? (
                        <Moon className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                      ) : (
                        <Sun className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                      )}
                      <span className="text-sm font-geometric font-medium text-zinc-950 dark:text-white">
                        {isId ? "Tampilan" : "Appearance"}
                      </span>
                    </div>
                    <div
                      role="group"
                      aria-label={isId ? "Pilih tema tampilan" : "Choose appearance theme"}
                      className="inline-flex items-center p-0.5 bg-black/5 dark:bg-white/10 shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => setTheme("dark")}
                        aria-pressed={theme === "dark"}
                        className={`px-3 py-1 text-xs font-geometric font-semibold transition cursor-pointer ${
                          theme === "dark"
                            ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-xs"
                            : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white"
                        }`}
                      >
                        {isId ? "Gelap" : "Dark"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTheme("light")}
                        aria-pressed={theme === "light"}
                        className={`px-3 py-1 text-xs font-geometric font-semibold transition cursor-pointer ${
                          theme === "light"
                            ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-xs"
                            : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white"
                        }`}
                      >
                        {isId ? "Terang" : "Light"}
                      </button>
                    </div>
                  </div>

                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Bell className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="block text-sm font-geometric font-medium text-zinc-950 dark:text-white">
                          {isId ? "Notifikasi Push" : "Push Notifications"}
                        </span>
                        <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {isId
                            ? "Pengingat harian & pembaruan program"
                            : "Daily check-in & coaching reminders"}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isPushOn}
                      aria-label={isId ? "Aktifkan atau matikan notifikasi" : "Toggle notifications"}
                      disabled={push.busy}
                      onClick={() => {
                        if (push.busy) return;
                        if (isPushOn) {
                          push.disable();
                        } else {
                          push.enable();
                        }
                      }}
                      className={`w-12 h-7 p-1 transition-colors duration-200 ease-in-out shrink-0 cursor-pointer ${
                        isPushOn ? "bg-zinc-950 dark:bg-white" : "bg-zinc-300 dark:bg-zinc-700"
                      } ${push.busy ? "opacity-50" : ""}`}
                    >
                      <div
                        className={`w-5 h-5 bg-white dark:bg-zinc-950 shadow-sm transition-transform duration-200 ease-in-out ${
                          isPushOn ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {pushFeedback && (
                  <p className="px-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {pushFeedback}
                  </p>
                )}
              </div>
            )}

            {view === "basic" && (
              <div className="space-y-5">
                {/* Profile Picture */}
                <div className={`${surfaceCardCls} p-4 flex items-center justify-between gap-3`}>
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-14 h-14 overflow-hidden bg-zinc-200/70 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                      {avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <UserIcon className="w-6 h-6 text-zinc-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="card-title text-zinc-950 dark:text-white">
                        {isId ? "Foto Profil" : "Profile Picture"}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        JPEG, PNG, WebP
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {avatarUrl && (
                      <button
                        type="button"
                        disabled={avatarBusy}
                        onClick={onRemoveAvatar}
                        className="h-9 px-3 border border-zinc-200 dark:border-white/15 bg-transparent text-xs font-geometric font-medium text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1 hover:bg-zinc-100 dark:hover:bg-white/10 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isId ? "Hapus" : "Remove"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={avatarBusy}
                      onClick={() => fileRef.current?.click()}
                      className="h-9 px-4 border border-zinc-300 dark:border-white/20 bg-white/80 dark:bg-white/5 text-xs font-geometric font-medium text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5 shrink-0 hover:bg-white dark:hover:bg-white/10 transition active:scale-95 cursor-pointer"
                    >
                      {avatarBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )}
                      <span>{isId ? "Unggah" : "Upload"}</span>
                    </button>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const picked = e.target.files?.[0];
                      e.currentTarget.value = "";
                      onPickAvatar(picked);
                    }}
                  />
                </div>

                {/* Personal Details */}
                <div className={`${surfaceCardCls} p-4 sm:p-5 space-y-4`}>
                  <h2 className="eyebrow-label text-[var(--ink-muted)]">
                    {isId ? "Data Diri" : "Personal Details"}
                  </h2>

                  <label className="block min-w-0">
                    <span className={labelSpanCls}>{isId ? "Nama Lengkap" : "Full Name"}</span>
                    <input
                      placeholder={isId ? "Masukkan nama lengkap Anda" : "Enter your full name"}
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className={inputCls}
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block min-w-0">
                      <span className={labelSpanCls}>{isId ? "Tanggal Lahir" : "Date of Birth"}</span>
                      <input
                        type="date"
                        value={form.dateOfBirth}
                        onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                        className={inputCls}
                      />
                    </label>

                    <label className="block min-w-0">
                      <span className={labelSpanCls}>{isId ? "Jenis Kelamin" : "Gender"}</span>
                      <select
                        value={form.gender}
                        onChange={(e) => setForm({ ...form, gender: e.target.value })}
                        className={inputCls}
                      >
                        <option value="">{isId ? "Pilih jenis kelamin" : "Select your gender"}</option>
                        {GENDER_OPTIONS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="block min-w-0">
                    <span className={labelSpanCls}>{isId ? "Pekerjaan" : "Occupation"}</span>
                    <input
                      placeholder={
                        isId
                          ? "cth. Software Engineer, Desainer, Pengusaha"
                          : "e.g. Software Engineer, Designer, Entrepreneur"
                      }
                      value={form.occupation}
                      onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                      className={inputCls}
                    />
                  </label>
                </div>

                {/* Contact Details */}
                <div className={`${surfaceCardCls} p-4 sm:p-5 space-y-4`}>
                  <h2 className="eyebrow-label text-[var(--ink-muted)]">
                    {t.profile.contactTitle}
                  </h2>

                  <div className="px-3.5 py-3 bg-white/70 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Mail className="w-4 h-4 text-zinc-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {isId ? "Email Terdaftar" : "Registered Email"}
                        </p>
                        <p className="text-xs sm:text-sm font-geometric font-medium text-zinc-950 dark:text-white truncate">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 px-2.5 py-0.5 bg-zinc-200/80 text-zinc-800 dark:bg-white/10 dark:text-zinc-200 text-[10px] font-mono">
                      {isId ? "Terverifikasi" : "Verified"}
                    </span>
                  </div>

                  <label className="block min-w-0">
                    <span className={labelSpanCls}>{isId ? "Nomor Telepon" : "Phone Number"}</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      placeholder="+62 812-3456-7890"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className={inputCls}
                    />
                  </label>

                  <label className="block min-w-0">
                    <span className={labelSpanCls}>{isId ? "Alamat" : "Street Address"}</span>
                    <input
                      placeholder={isId ? "cth. Jl. Senopati No. 12" : "e.g. Jl. Senopati No. 12"}
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      className={inputCls}
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block min-w-0">
                      <span className={labelSpanCls}>{isId ? "Kota" : "City"}</span>
                      <input
                        placeholder="Jakarta Selatan"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        className={inputCls}
                      />
                    </label>

                    <label className="block min-w-0">
                      <span className={labelSpanCls}>{isId ? "Provinsi" : "Province / State"}</span>
                      <input
                        placeholder="DKI Jakarta"
                        value={form.province}
                        onChange={(e) => setForm({ ...form, province: e.target.value })}
                        className={inputCls}
                      />
                    </label>
                  </div>
                </div>

                {/* Emergency Contact */}
                <div className={`${surfaceCardCls} p-4 sm:p-5 space-y-4`}>
                  <h2 className="eyebrow-label text-[var(--ink-muted)]">
                    {t.profile.emergencyTitle}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block min-w-0">
                      <span className={labelSpanCls}>
                        {isId ? "Nama Kontak Darurat" : "Emergency Contact Name"}
                      </span>
                      <input
                        placeholder={isId ? "cth. Budi (Pasangan)" : "e.g. Jane Doe (Spouse)"}
                        value={form.emergencyContactName}
                        onChange={(e) =>
                          setForm({ ...form, emergencyContactName: e.target.value })
                        }
                        className={inputCls}
                      />
                    </label>

                    <label className="block min-w-0">
                      <span className={labelSpanCls}>
                        {isId ? "Telepon Kontak Darurat" : "Emergency Contact Phone"}
                      </span>
                      <input
                        type="tel"
                        inputMode="tel"
                        placeholder="+62 811-2233-4455"
                        value={form.emergencyContactPhone}
                        onChange={(e) =>
                          setForm({ ...form, emergencyContactPhone: e.target.value })
                        }
                        className={inputCls}
                      />
                    </label>
                  </div>
                </div>

                {/* Back & Save Action Bar */}
                <div className="grid grid-cols-3 gap-3 pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={close}
                    className={`col-span-1 w-full ${backButtonCls}`}
                  >
                    <span>{t.common.back}</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={saveProfile}
                    className="col-span-2 w-full h-12 bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99] transition cursor-pointer"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    <span>{t.common.saveChanges}</span>
                  </button>
                </div>
              </div>
            )}

            {view === "security" && (
              <div className="space-y-5">
                <form
                  className="space-y-5"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setMsg(null);
                    setSaving(true);
                    try {
                      const res = await wellnessChangePassword(pw);
                      setMsg(
                        res.success
                          ? {
                              type: "success",
                              text: isId
                                ? "Kata sandi berhasil diperbarui."
                                : "Password successfully updated.",
                            }
                          : {
                              type: "error",
                              text:
                                res.message ||
                                (isId ? "Gagal memperbarui kata sandi." : "Failed to update password."),
                            }
                      );
                      if (res.success) {
                        setPw({ currentPassword: "", newPassword: "", confirmPassword: "" });
                      }
                    } catch {
                      setMsg({
                        type: "error",
                        text: isId
                          ? "Terjadi kesalahan koneksi. Silakan coba lagi."
                          : "Connection error. Please try again.",
                      });
                    } finally {
                      setSaving(false);
                    }
                  }}
                >
                  <div className={`${surfaceCardCls} p-4 sm:p-5 space-y-4`}>
                    <label className="block min-w-0">
                      <span className={labelSpanCls}>
                        {isId ? "Kata Sandi Saat Ini" : "Current Password"}
                      </span>
                      <input
                        type="password"
                        placeholder={
                          isId
                            ? "Kosongkan jika akun hanya login Google"
                            : "Leave blank if Google-only account"
                        }
                        value={pw.currentPassword}
                        onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                        className={inputCls}
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="block min-w-0">
                        <span className={labelSpanCls}>
                          {isId ? "Kata Sandi Baru" : "New Password"}
                        </span>
                        <input
                          type="password"
                          placeholder={isId ? "Masukkan kata sandi baru" : "Enter your new password"}
                          value={pw.newPassword}
                          onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                          className={inputCls}
                        />
                      </label>

                      <label className="block min-w-0">
                        <span className={labelSpanCls}>
                          {isId ? "Konfirmasi Kata Sandi Baru" : "Confirm New Password"}
                        </span>
                        <input
                          type="password"
                          placeholder={
                            isId ? "Masukkan ulang kata sandi baru" : "Re-enter your new password"
                          }
                          value={pw.confirmPassword}
                          onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })}
                          className={inputCls}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={close}
                      className={`col-span-1 w-full ${backButtonCls}`}
                    >
                      <span>{t.common.back}</span>
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="col-span-2 w-full h-12 bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99] transition cursor-pointer"
                    >
                      {saving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                      <span>{isId ? "Perbarui Kata Sandi" : "Update Password"}</span>
                    </button>
                  </div>
                </form>

                <div className={`${surfaceCardCls} p-4 space-y-1.5`}>
                  <div className="flex items-center gap-2 text-xs font-geometric font-semibold text-zinc-950 dark:text-white">
                    <ShieldCheck className="w-4 h-4 text-zinc-700 dark:text-zinc-200" />
                    <span>
                      {isId ? "Keamanan Sesi & Kredensial" : "Session & Credential Security"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {isId
                      ? "Sesi Anda dilindungi oleh cookie HTTP terenkripsi dan JWT. Kata sandi di-hash menggunakan standar keamanan bcrypt."
                      : "Your session is protected with encrypted HTTP cookies and JSON Web Tokens. Passwords are salted and hashed with bcrypt."}
                  </p>
                </div>
              </div>
            )}

            {view === "notifications" && <NotificationPrefs />}

            {view === "inbox_history" && <InboxAndHistorySection />}

            {isAccountView && (
              <div className="space-y-4">
                <dl className={`${surfaceCardCls} divide-y divide-zinc-200/60 dark:divide-white/10 text-xs overflow-hidden`}>
                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <dt className="text-zinc-500 dark:text-zinc-400">
                      {isId ? "Email Terdaftar" : "Registered Email"}
                    </dt>
                    <dd className="font-medium text-zinc-950 dark:text-white truncate">
                      {user.email}
                    </dd>
                  </div>
                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <dt className="text-zinc-500 dark:text-zinc-400">
                      {isId ? "Status Akun" : "Account Status"}
                    </dt>
                    <dd className="inline-flex items-center gap-1.5 font-medium capitalize text-zinc-950 dark:text-zinc-100">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{user.status.toLowerCase()}</span>
                    </dd>
                  </div>
                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <dt className="text-zinc-500 dark:text-zinc-400">
                      {isId ? "Anggota Sejak" : "Member Since"}
                    </dt>
                    <dd className="font-medium text-zinc-950 dark:text-white">
                      {formatDateWib(user.createdAt)}
                    </dd>
                  </div>
                </dl>

                <div className={`${surfaceCardCls} divide-y divide-zinc-200/60 dark:divide-white/10 overflow-hidden`}>
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowPasswordForm((prev) => !prev)}
                      aria-expanded={showPasswordForm}
                      className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-geometric font-medium text-zinc-950 dark:text-white hover:opacity-80 transition cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Lock className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                        <span>{isId ? "Ubah Kata Sandi" : "Change Password"}</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                          showPasswordForm ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {showPasswordForm && (
                      <form
                        className="px-4 pb-4 pt-2 border-t border-zinc-200/60 dark:border-white/10 space-y-3.5"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setMsg(null);
                          setSaving(true);
                          try {
                            const res = await wellnessChangePassword(pw);
                            setMsg(
                              res.success
                                ? {
                                    type: "success",
                                    text: isId
                                      ? "Kata sandi berhasil diperbarui."
                                      : "Password successfully updated.",
                                  }
                                : {
                                    type: "error",
                                    text:
                                      res.message ||
                                      (isId
                                        ? "Gagal memperbarui kata sandi."
                                        : "Failed to update password."),
                                  }
                            );
                            if (res.success) {
                              setPw({ currentPassword: "", newPassword: "", confirmPassword: "" });
                              setShowPasswordForm(false);
                            }
                          } catch {
                            setMsg({
                              type: "error",
                              text: isId
                                ? "Terjadi kesalahan koneksi. Silakan coba lagi."
                                : "Connection error. Please try again.",
                            });
                          } finally {
                            setSaving(false);
                          }
                        }}
                      >
                        <label className="block min-w-0">
                          <span className={labelSpanCls}>
                            {isId ? "Kata Sandi Saat Ini" : "Current Password"}
                          </span>
                          <input
                            type="password"
                            placeholder={
                              isId
                                ? "Kosongkan jika akun hanya login Google"
                                : "Leave blank if Google-only account"
                            }
                            value={pw.currentPassword}
                            onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                            className={inputCls}
                          />
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <label className="block min-w-0">
                            <span className={labelSpanCls}>
                              {isId ? "Kata Sandi Baru" : "New Password"}
                            </span>
                            <input
                              type="password"
                              placeholder={
                                isId ? "Masukkan kata sandi baru" : "Enter your new password"
                              }
                              value={pw.newPassword}
                              onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                              className={inputCls}
                            />
                          </label>
                          <label className="block min-w-0">
                            <span className={labelSpanCls}>
                              {isId ? "Konfirmasi Kata Sandi Baru" : "Confirm New Password"}
                            </span>
                            <input
                              type="password"
                              placeholder={
                                isId ? "Masukkan ulang kata sandi baru" : "Re-enter your new password"
                              }
                              value={pw.confirmPassword}
                              onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })}
                              className={inputCls}
                            />
                          </label>
                        </div>
                        <button
                          type="submit"
                          disabled={saving}
                          className="w-full h-11 bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99] transition cursor-pointer"
                        >
                          {saving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Lock className="w-4 h-4" />
                          )}
                          <span>{isId ? "Perbarui Kata Sandi" : "Update Password"}</span>
                        </button>
                      </form>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleExportData}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-geometric font-medium text-zinc-950 dark:text-white hover:opacity-80 transition cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Download className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                      <span>{isId ? "Unduh Data Akun (.json)" : "Download Account Data (.json)"}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-zinc-400" />
                  </button>

                  <button
                    type="button"
                    onClick={handleClearCache}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-geometric font-medium text-zinc-950 dark:text-white hover:opacity-80 transition cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <RotateCcw className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                      <span>{isId ? "Bersihkan Cache Lokal" : "Clear Local Cache"}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-zinc-400" />
                  </button>

                  <a
                    href={buildConciergeWhatsAppUrl(
                      `Hello ${BRAND.name} Concierge, I need assistance with my account (${user.email}).`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-geometric font-medium text-zinc-950 dark:text-white hover:opacity-80 transition"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <LifeBuoy className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                      <span>{isId ? "Hubungi Layanan Bantuan" : "Contact Concierge Support"}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-zinc-400" />
                  </a>

                  <button
                    type="button"
                    onClick={onDeleteAccount}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-geometric font-medium text-[var(--semantic-red)] hover:opacity-80 transition cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Trash2 className="w-4 h-4" />
                      <span>{isId ? "Hapus Akun Permanen" : "Delete Account Permanently"}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-60" />
                  </button>
                </div>
              </div>
            )}

            {!hasOwnSubmitBar && (
              <div className="pt-2">
                <button type="button" onClick={close} className={backButtonCls}>
                  <span>{t.common.back}</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </SwipeableDetailPage>
  );
}
