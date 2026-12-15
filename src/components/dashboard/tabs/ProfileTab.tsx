"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND } from "@/wellness/brand";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { LocaleToggle } from "@/components/common/LocaleToggle";
import { useTheme } from "@/components/theme/ThemeProvider";
import {
  Bell,
  Camera,
  ChevronRight,
  Globe,
  Inbox,
  LogOut,
  Moon,
  Settings,
  Sun,
  User as UserIcon,
} from "lucide-react";
import { wellnessUpdateProfile } from "@/wellness/actions/account";
import { calculateAgeFromDob } from "@/wellness/validators/auth";
import {
  type HeaderProfileMenuActions,
} from "./shared";
import type { UserProfile } from "../types";
import { usePushNotifications } from "./usePushNotifications";
import {
  Banner,
  ProfileSectionView,
  type Msg,
  type PasswordFormState,
  type ProfileView,
} from "./profile/ProfileSectionForms";

export type ProfileUser = UserProfile;

function resizeToAvatar(file: File, size = 384): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("This file is not a valid image."));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Image processing is not supported."));
        ctx.drawImage(
          img,
          (img.width - side) / 2,
          (img.height - side) / 2,
          side,
          side,
          0,
          0,
          size,
          size
        );
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileTab({
  user,
  headerVisible,
  viewMode: _viewMode,
  onChangeViewMode: _onChangeViewMode,
  resetNonce,
  onSubViewChange,
  targetSection,
  profileMenuActions,
  onLogout,
  onDeleteAccount,
}: {
  user: ProfileUser;
  headerVisible: boolean;
  viewMode?: "intro" |"menu";
  onChangeViewMode?: (next: "intro" |"menu") => void;
  resetNonce?: number;
  onSubViewChange?: (active: boolean) => void;
  targetSection?: { view: ProfileView; nonce: number } | null;
  profileMenuActions?: HeaderProfileMenuActions;
  onLogout: () => void;
  onDeleteAccount: () => void;
}) {
  void _viewMode;
  void _onChangeViewMode;
  const router = useRouter();
  const { locale, t } = useLocale();
  const { theme, setTheme } = useTheme();
  const push = usePushNotifications();
  const isPushOn = push.status === "on";
  const pushFeedback = push.error || push.notice || push.unsupportedReason;
  const isId = locale === "id";

  const [view, setView] = useState<ProfileView | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl ?? null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const quickAvatarRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onSubViewChange?.(Boolean(view));
  }, [view, onSubViewChange]);

  useEffect(() => {
    if (resetNonce && resetNonce > 0) {
      setView(null);
      setMsg(null);
    }
  }, [resetNonce]);

  useEffect(() => {
    if (targetSection?.view) {
      setView(targetSection.view);
      setMsg(null);
    }
  }, [targetSection]);

  const [form, setForm] = useState({
    fullName: user.fullName ||"",
    phone: user.phone ||"",
    dateOfBirth: user.dateOfBirth ||"",
    gender: user.gender ||"",
    occupation: user.occupation ||"",
    address: user.address ||"",
    city: user.city ||"",
    province: user.province ||"",
    emergencyContactName: user.emergencyContactName ||"",
    emergencyContactPhone: user.emergencyContactPhone ||"",
  });

  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState<PasswordFormState>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const saveProfile = async () => {
    setMsg(null);
    const name = form.fullName.trim();
    if (name.length < 3) {
      return setMsg({
        type: "error",
        text: isId ? "Nama lengkap minimal 3 karakter." : "Full name must be at least 3 characters.",
      });
    }
    if (form.dateOfBirth) {
      const age = calculateAgeFromDob(form.dateOfBirth);
      if (age < 10 || age > 120) {
        return setMsg({
          type: "error",
          text: isId ? "Masukkan tanggal lahir yang valid." : "Enter a realistic date of birth.",
        });
      }
    }
    setSaving(true);
    try {
      const res = await wellnessUpdateProfile({
        fullName: name,
        phone: form.phone.trim(),
        dateOfBirth: form.dateOfBirth ||"",
        gender: form.gender ||"",
        occupation: form.occupation.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        province: form.province.trim(),
        emergencyContactName: form.emergencyContactName.trim(),
        emergencyContactPhone: form.emergencyContactPhone.trim(),
      });
      if (!res.success) {
        setMsg({
          type: "error",
          text: res.message || (isId ? "Gagal menyimpan perubahan." : "Failed to save."),
        });
        return;
      }
      setMsg({
        type: "success",
        text: isId ? "Perubahan berhasil disimpan." : "Changes saved successfully.",
      });
      router.refresh();
    } catch {
      setMsg({
        type: "error",
        text: isId ? "Terjadi kesalahan koneksi. Silakan coba lagi." : "Connection error. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const onPickAvatar = async (file: File | undefined) => {
    if (!file) return;
    setMsg(null);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      return setMsg({
        type: "error",
        text: isId ? "Pilih gambar berformat JPEG, PNG, atau WebP." : "Please choose a JPEG, PNG, or WebP image.",
      });
    }
    setAvatarBusy(true);
    try {
      const dataUrl = await resizeToAvatar(file);
      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        headers: {"Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || (isId ? "Gagal mengunggah foto." : "Upload failed."));
      }
      setAvatarUrl(json.avatarUrl);
      setMsg({
        type: "success",
        text: isId ? "Foto profil berhasil diperbarui." : "Profile picture updated.",
      });
      router.refresh();
    } catch (err) {
      setMsg({
        type: "error",
        text: err instanceof Error ? err.message : isId ? "Gagal mengunggah foto." : "Upload failed.",
      });
    } finally {
      setAvatarBusy(false);
    }
  };

  const onRemoveAvatar = async () => {
    setMsg(null);
    setAvatarBusy(true);
    try {
      const res = await fetch("/api/profile/avatar", { method: "DELETE" });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || (isId ? "Gagal menghapus foto." : "Failed to remove picture."));
      }
      setAvatarUrl(null);
      setMsg({
        type: "success",
        text: isId ? "Foto profil dihapus." : "Profile picture removed.",
      });
      router.refresh();
    } catch (err) {
      setMsg({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : isId
              ? "Gagal menghapus foto."
              : "Failed to remove picture.",
      });
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleExportData = () => {
    const payload = {
      user: {
        id: user.id,
        email: user.email,
        fullName: form.fullName,
        phone: form.phone,
        dateOfBirth: form.dateOfBirth,
        gender: form.gender,
        occupation: form.occupation,
        address: form.address,
        city: form.city,
        province: form.province,
        emergencyContactName: form.emergencyContactName,
        emergencyContactPhone: form.emergencyContactPhone,
        status: user.status,
        createdAt: user.createdAt,
      },
      exportedAt: new Date().toISOString(),
      platform: BRAND.platform,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wellness-profile-${user.id.slice(0, 8)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg({
      type: "success",
      text: isId ? "Arsip data profil berhasil diunduh." : "Profile data archive exported successfully.",
    });
  };

  const handleClearCache = async () => {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      try {
        localStorage.removeItem("wellness_cached_feed");
        sessionStorage.clear();
      } catch {
        // ignore
      }
      setMsg({
        type: "success",
        text: isId ? "Cache lokal berhasil dibersihkan." : "Local cache successfully cleared.",
      });
    } catch {
      setMsg({
        type: "error",
        text: isId ? "Gagal membersihkan cache browser." : "Failed to clear browser cache.",
      });
    }
  };

  return (
    <>
      {!view ? (
        <div className="profile-detail-scope max-w-2xl w-full mx-auto space-y-6 pt-1 pb-12">
          <Banner msg={msg} />

          {/* Clean Standard App Profile Header */}
          <section className="bg-[#ececea] dark:bg-white/[0.04] p-4 sm:p-5 border border-zinc-200/60 dark:border-white/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative shrink-0">
                <div className="w-14 h-14 sm:w-16 sm:h-16 overflow-hidden bg-zinc-200 dark:bg-zinc-800 border border-zinc-300/70 dark:border-white/15 flex items-center justify-center">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt={form.fullName ||"Profile"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserIcon className="w-7 h-7 text-zinc-500 dark:text-zinc-400" />
                  )}
                </div>
                <input
                  ref={quickAvatarRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    void onPickAvatar(e.target.files?.[0]);
                    e.currentTarget.value ="";
                  }}
                />
                <button
                  type="button"
                  disabled={avatarBusy}
                  onClick={() => quickAvatarRef.current?.click()}
                  aria-label="Update profile picture"
                  title="Update profile picture"
                  className="absolute -bottom-0.5 -right-0.5 w-6 h-6 bg-zinc-950 text-white border border-white/80 flex items-center justify-center active:scale-95 transition cursor-pointer disabled:opacity-50"
                >
                  <Camera className="w-3 h-3" />
                </button>
              </div>

              <div className="min-w-0 space-y-0.5">
                <h1 className="text-base sm:text-lg font-geometric font-semibold text-zinc-950 dark:text-white truncate leading-snug">
                  {form.fullName || t.profile.memberProfile}
                </h1>
                <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 truncate">
                  {user.email}
                </p>
                {(form.city || form.phone) && (
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {[form.city, form.phone].filter(Boolean).join(" ·")}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setMsg(null);
                setView("basic");
              }}
              className="shrink-0 h-8 px-3.5 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-xs font-geometric font-semibold active:scale-95 transition cursor-pointer"
            >
              {isId ? "Edit" : "Edit"}
            </button>
          </section>

          {/* Preferences Group: Language, Appearance & Push Notifications */}
          <section className="space-y-1.5">
            <h2 className="px-1 eyebrow-label text-[var(--ink-muted)]">
              {isId ? "Preferensi" : "Preferences"}
            </h2>
            <div className="bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10 divide-y divide-zinc-200/60 dark:divide-white/10 overflow-hidden">
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Globe className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                  <span className="text-sm font-geometric font-medium text-zinc-950 dark:text-white">
                    {t.common.languageLabel}
                  </span>
                </div>
                <LocaleToggle variant="pill" confirmReload className="shrink-0" />
              </div>

              <div className="px-4 py-3 flex items-center justify-between gap-3">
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
          </section>

          {/* History Group */}
          <section className="space-y-1.5">
            <h2 className="px-1 eyebrow-label text-[var(--ink-muted)]">
              {isId ? "Riwayat" : "History"}
            </h2>
            <div className="bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setMsg(null);
                  setView("inbox_history");
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-85 active:opacity-75 transition cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Inbox className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                  <span className="text-sm font-geometric font-medium text-zinc-950 dark:text-white truncate">
                    {isId ? "Kotak Masuk & Riwayat Pembayaran" : "Inbox & Payment History"}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
              </button>
            </div>
          </section>

          {/* Account Group */}
          <section className="space-y-1.5">
            <h2 className="px-1 eyebrow-label text-[var(--ink-muted)]">
              {isId ? "Akun" : "Account"}
            </h2>
            <div className="bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setMsg(null);
                  setView("account");
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-85 active:opacity-75 transition cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Settings className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                  <span className="text-sm font-geometric font-medium text-zinc-950 dark:text-white truncate">
                    {isId ? "Akun, Keamanan & Bantuan" : "Account, Security & Support"}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
              </button>
            </div>
          </section>

          {/* Direct Log Out Button */}
          <button
            type="button"
            onClick={onLogout}
            className="w-full bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10 px-4 py-3.5 flex items-center justify-center gap-2 text-sm font-geometric font-semibold text-[var(--semantic-red)] hover:opacity-90 active:scale-[0.99] transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{isId ? "Keluar Akun" : "Log Out"}</span>
          </button>

          {/* Legal Links & Copyright */}
          <footer className="pt-2 flex flex-col items-center gap-2 text-center">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              <Link
                href="/terms"
                className="hover:text-zinc-950 dark:hover:text-white transition"
              >
                {isId ? "Ketentuan Layanan" : "Terms of Service"}
              </Link>
              <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">
                ·
              </span>
              <Link
                href="/privacy"
                className="hover:text-zinc-950 dark:hover:text-white transition"
              >
                {isId ? "Kebijakan Privasi" : "Privacy Policy"}
              </Link>
            </div>
            <span className="text-[10px] font-geometric tabular-nums text-zinc-400 dark:text-zinc-500">
              {BRAND.copyright}
            </span>
          </footer>
        </div>
      ) : (
        <ProfileSectionView
          view={view}
          onBack={() => {
            setView(null);
            setMsg(null);
          }}
          user={user}
          avatarUrl={avatarUrl}
          avatarBusy={avatarBusy}
          fileRef={fileRef}
          onPickAvatar={onPickAvatar}
          onRemoveAvatar={onRemoveAvatar}
          form={form}
          setForm={setForm}
          saving={saving}
          setSaving={setSaving}
          saveProfile={saveProfile}
          pw={pw}
          setPw={setPw}
          msg={msg}
          setMsg={setMsg}
          handleExportData={handleExportData}
          handleClearCache={handleClearCache}
          onDeleteAccount={onDeleteAccount}
        />
      )}
    </>
  );
}
