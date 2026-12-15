"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND } from "@/wellness/brand";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import { ArrowUpRight, User as UserIcon } from "lucide-react";
import { DEFAULT_PROFILE_BANNER } from "../profileBannerStorage";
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
  const push = usePushNotifications();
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

          {/* Profile Banner Header: Centered Photo (click to change) & Username Only */}
          <section className="bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10 overflow-hidden">
            <div className="relative h-28 sm:h-36 w-full bg-zinc-900 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={DEFAULT_PROFILE_BANNER}
                alt=""
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/25 pointer-events-none" />
            </div>

            <div className="px-4 pb-5 -mt-10 sm:-mt-12 relative z-10 flex flex-col items-center text-center gap-2.5">
              <input
                ref={quickAvatarRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  void onPickAvatar(e.target.files?.[0]);
                  e.currentTarget.value = "";
                }}
              />
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => quickAvatarRef.current?.click()}
                aria-label={isId ? "Ubah foto profil" : "Change profile picture"}
                title={isId ? "Ketuk untuk ubah foto" : "Tap to change photo"}
                className="w-20 h-20 sm:w-24 sm:h-24 overflow-hidden bg-zinc-200 dark:bg-zinc-800 border-4 border-[#FAFAFA] dark:border-[#08090b] flex items-center justify-center shadow-md active:scale-95 transition cursor-pointer disabled:opacity-50"
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={form.fullName || "Profile"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-8 h-8 text-zinc-500 dark:text-zinc-400" />
                )}
              </button>

              <h1 className="text-base sm:text-lg font-geometric font-semibold text-zinc-950 dark:text-white truncate max-w-full">
                {form.fullName || t.profile.memberProfile}
              </h1>
            </div>
          </section>

          {/* Clean Settings Menu: Profile, Preferences, History, Account */}
          <section className="space-y-1.5">
            <h2 className="px-1 eyebrow-label text-[var(--ink-muted)]">
              {isId ? "Pengaturan" : "Settings"}
            </h2>
            <div className="bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10 divide-y divide-zinc-200/60 dark:divide-white/10 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setMsg(null);
                  setView("basic");
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-85 active:opacity-75 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-sm font-geometric font-medium text-zinc-950 dark:text-white">
                    {isId ? "Profil" : "Profile"}
                  </span>
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {isId ? "Biodata, kontak & kontak darurat" : "Personal details & contacts"}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMsg(null);
                  setView("preferences");
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-85 active:opacity-75 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-sm font-geometric font-medium text-zinc-950 dark:text-white">
                    {isId ? "Preferensi" : "Preferences"}
                  </span>
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {isId ? "Bahasa, tampilan & notifikasi" : "Language, appearance & notifications"}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMsg(null);
                  setView("inbox_history");
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-85 active:opacity-75 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-sm font-geometric font-medium text-zinc-950 dark:text-white">
                    {isId ? "Riwayat Transaksi" : "Transaction History"}
                  </span>
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {isId ? "Pembelian program" : "Program purchases"}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMsg(null);
                  setView("account");
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-85 active:opacity-75 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-sm font-geometric font-medium text-zinc-950 dark:text-white">
                    {isId ? "Akun" : "Account"}
                  </span>
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {isId ? "Kata sandi, bantuan & hapus akun" : "Password, support & delete"}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-400 shrink-0" />
              </button>

              <Link
                href="/terms"
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-85 active:opacity-75 transition"
              >
                <span className="text-sm font-geometric font-medium text-zinc-950 dark:text-white">
                  {isId ? "Ketentuan Layanan" : "Terms of Service"}
                </span>
                <ArrowUpRight className="w-4 h-4 text-zinc-400 shrink-0" />
              </Link>

              <Link
                href="/privacy"
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-85 active:opacity-75 transition"
              >
                <span className="text-sm font-geometric font-medium text-zinc-950 dark:text-white">
                  {isId ? "Kebijakan Privasi" : "Privacy Policy"}
                </span>
                <ArrowUpRight className="w-4 h-4 text-zinc-400 shrink-0" />
              </Link>
            </div>
          </section>

          {/* Direct Log Out Button (No Icon) */}
          <button
            type="button"
            onClick={onLogout}
            className="w-full bg-[#ececea] dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/10 px-4 py-3.5 flex items-center justify-center text-sm font-geometric font-semibold text-[var(--semantic-red)] hover:opacity-90 active:scale-[0.99] transition cursor-pointer"
          >
            <span>{isId ? "Keluar Akun" : "Log Out"}</span>
          </button>

          {/* Copyright */}
          <footer className="pt-2 flex flex-col items-center text-center">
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
          push={push}
        />
      )}
    </>
  );
}
