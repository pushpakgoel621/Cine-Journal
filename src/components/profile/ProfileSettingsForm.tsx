"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";
import Banner from "@/components/profile/Banner";
import ShareProfile from "@/components/profile/ShareProfile";
import { BANNER_PRESETS, findPreset, presetValue } from "@/lib/banners";

/** Shrinks big photos before upload: the host rejects request bodies over ~4.5 MB. */
async function shrinkImage(file: File, maxSide: number): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1_500_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}

type ProfileData = {
  id: string;
  displayName: string;
  username: string | null;
  email: string;
  image: string | null;
  coverImage: string | null;
  memberSince?: string;
};

export default function ProfileSettingsForm({ user }: { user: ProfileData }) {
  const formId = useId();
  const router = useRouter();
  const { addToast } = useToast();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username ?? "");
  const [image, setImage] = useState(user.image);
  const [coverImage, setCoverImage] = useState(user.coverImage);
  const [uploading, setUploading] = useState<"image" | "coverImage" | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: "image" | "coverImage") => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(field);
    try {
      const formData = new FormData();
      formData.append("file", await shrinkImage(file, field === "coverImage" ? 1800 : 600), "upload.jpg");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed. Try a smaller image.");
      if (field === "image") setImage(data.url);
      else setCoverImage(data.url);
      addToast("Image uploaded. Save to keep it.", "info");
    } catch (error) {
      addToast(error instanceof Error ? error.message : "Couldn't upload the image", "error");
    } finally {
      setUploading(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setUsernameError(null);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, username: username || null, image, coverImage }),
      });
      const data = await res.json();
      if (res.status === 409) {
        setUsernameError(data.error);
        return;
      }
      if (!res.ok) {
        const fieldError = data.details?.fieldErrors?.username?.[0];
        if (fieldError) {
          setUsernameError(fieldError);
          return;
        }
        throw new Error(data.error || "Couldn't update your profile");
      }
      addToast("Profile saved", "success");
      router.refresh();
    } catch (error) {
      addToast(error instanceof Error ? error.message : "Couldn't update your profile", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="profile-settings">
      <Banner value={coverImage}>
        <div className="profile-cover-actions">
          <button
            type="button"
            className="btn btn-sm btn-overlay"
            onClick={() => setPickerOpen((o) => !o)}
            aria-expanded={pickerOpen}
            aria-controls={`${formId}-banners`}
          >
            <Icon name="camera" size={16} />
            {pickerOpen ? "Close" : "Change banner"}
          </button>
        </div>
      </Banner>

      <div className="profile-identity">
        <div className="profile-avatar">
          <Avatar src={image} name={displayName || user.displayName} size="lg" />
          <label className="icon-btn icon-btn-solid file-btn profile-avatar-btn" title="Change photo">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="visually-hidden"
              onChange={(e) => handleUpload(e, "image")}
              disabled={uploading !== null}
            />
            <Icon name="camera" size={16} label={uploading === "image" ? "Uploading photo" : "Change photo"} />
          </label>
        </div>
        <div className="profile-text">
          <h1 className="profile-name">{user.displayName}</h1>
          {user.username && <p className="profile-handle">@{user.username}</p>}
          {user.memberSince && <p className="profile-since">Member since {user.memberSince}</p>}
        </div>
        {user.username && (
          <div className="profile-actions">
            <ShareProfile path={`/u/${user.username}`} name={user.displayName} />
            <Link href={`/u/${user.username}`} className="btn btn-secondary btn-sm">
              View public page
            </Link>
          </div>
        )}
      </div>

      {pickerOpen && (
        <div className="card banner-picker" id={`${formId}-banners`}>
          <h2 className="card-title">Pick a banner</h2>
          <ul className="banner-grid">
            {BANNER_PRESETS.map((preset) => {
              const selected = coverImage === presetValue(preset.id);
              return (
                <li key={preset.id}>
                  <button
                    type="button"
                    className={`banner-swatch ${selected ? "is-selected" : ""}`}
                    style={{ background: preset.background }}
                    onClick={() => setCoverImage(presetValue(preset.id))}
                    aria-pressed={selected}
                  >
                    <span className="banner-swatch-name">{preset.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="banner-picker-actions">
            <label className="btn btn-secondary btn-sm file-btn">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="visually-hidden"
                onChange={(e) => handleUpload(e, "coverImage")}
                disabled={uploading !== null}
              />
              <Icon name="camera" size={16} />
              {uploading === "coverImage" ? "Uploading…" : "Upload your own"}
            </label>
            {coverImage && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCoverImage(null)}>
                Remove banner
              </button>
            )}
            <span className="form-hint">
              {findPreset(coverImage) ? "Using a preset. " : coverImage ? "Using your own image. " : ""}
              Press “Save profile” to keep your choice.
            </span>
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="card-title">Your details</h2>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor={`${formId}-name`} className="form-label">
              Display name
            </label>
            <input
              id={`${formId}-name`}
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="form-input"
              required
              minLength={2}
              maxLength={50}
              autoComplete="name"
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${formId}-username`} className="form-label">
              Username
            </label>
            <div className="input-prefix">
              <span aria-hidden="true">@</span>
              <input
                id={`${formId}-username`}
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                placeholder="yourname"
                className="form-input"
                minLength={3}
                maxLength={20}
                aria-invalid={!!usernameError}
                aria-describedby={`${formId}-username-help`}
              />
            </div>
            <p id={`${formId}-username-help`} className={usernameError ? "field-error" : "form-hint"}>
              {usernameError ?? "Gives you a public page with your public lists and favourite films."}
            </p>
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={isSaving || uploading !== null}>
            {isSaving ? "Saving…" : "Save profile"}
          </button>
        </div>
      </div>
    </form>
  );
}
