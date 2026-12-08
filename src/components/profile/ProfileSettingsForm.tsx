"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";

type ProfileData = {
  id: string;
  displayName: string;
  username: string | null;
  email: string;
  image: string | null;
  coverImage: string | null;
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
  const [usernameError, setUsernameError] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: "image" | "coverImage") => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(field);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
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
      <div className={`profile-cover ${coverImage ? "" : "profile-cover-empty"}`}>
        {coverImage && (
          // eslint-disable-next-line @next/next/no-img-element -- user-chosen banner, any host
          <img src={coverImage} alt="" className="profile-cover-img" />
        )}
        <label className="btn btn-sm btn-overlay file-btn profile-cover-btn">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="visually-hidden"
            onChange={(e) => handleUpload(e, "coverImage")}
            disabled={uploading !== null}
          />
          <Icon name="camera" size={16} />
          {uploading === "coverImage" ? "Uploading…" : coverImage ? "Change banner" : "Add a banner"}
        </label>
      </div>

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
        <div>
          <h1 className="profile-name">{user.displayName}</h1>
          {user.username && <p className="profile-handle">@{user.username}</p>}
        </div>
      </div>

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
