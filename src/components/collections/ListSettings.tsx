"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import Modal from "@/components/Modal";
import { useToast } from "@/components/Toast";

/** Rename a list, change its description or who can see it. */
export default function ListSettings(props: {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
}) {
  const router = useRouter();
  const { addToast } = useToast();
  const formId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState(props.title);
  const [description, setDescription] = useState(props.description ?? "");
  const [isPublic, setIsPublic] = useState(props.isPublic);

  const open = () => {
    setTitle(props.title);
    setDescription(props.description ?? "");
    setIsPublic(props.isPublic);
    setIsOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch(`/api/collections/${props.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description: description.trim() || null, isPublic }),
      });
      if (!res.ok) throw new Error();
      setIsOpen(false);
      addToast("List updated", "success");
      router.refresh();
    } catch {
      addToast("Couldn't update the list", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <button type="button" className="btn btn-secondary btn-sm" onClick={open}>
        <Icon name="edit" size={16} />
        Edit list
      </button>
      {isOpen && (
        <Modal title="Edit list" onClose={() => setIsOpen(false)}>
          <form onSubmit={save} className="create-list-form">
            <div className="form-field">
              <label htmlFor={`${formId}-title`} className="form-label">
                Name
              </label>
              <input
                id={`${formId}-title`}
                className="form-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor={`${formId}-desc`} className="form-label">
                Description <span className="form-label-quiet">(optional)</span>
              </label>
              <textarea
                id={`${formId}-desc`}
                className="form-textarea"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
              />
            </div>
            <label className="checkbox">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
              <span>Show this list on my public profile</span>
            </label>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setIsOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={isSaving || !title.trim()}>
                {isSaving ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
