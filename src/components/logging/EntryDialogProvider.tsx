"use client";

import { createContext, ReactNode, useCallback, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/Modal";
import Icon from "@/components/Icon";
import AddEntryForm from "@/components/logging/AddEntryForm";
import type { WatchLogFormData } from "@/lib/constants";

interface OpenOptions {
  initialData?: WatchLogFormData;
  title?: string;
  /** Runs after a successful save (the current page is also refreshed). */
  onSaved?: () => void;
}

interface EntryDialogContextType {
  openEntryDialog: (options?: OpenOptions) => void;
}

const EntryDialogContext = createContext<EntryDialogContextType | null>(null);

export function useEntryDialog() {
  const ctx = useContext(EntryDialogContext);
  if (!ctx) throw new Error("useEntryDialog must be used within EntryDialogProvider");
  return ctx;
}

/**
 * One add/edit dialog for the whole signed-in app, opened by the floating
 * button, the dashboard, the watchlist and the Library.
 */
export function EntryDialogProvider({
  initialCustomTags,
  children,
}: {
  initialCustomTags: string[];
  children: ReactNode;
}) {
  const router = useRouter();
  const [options, setOptions] = useState<OpenOptions | null>(null);
  const [customTags, setCustomTags] = useState(initialCustomTags);

  const openEntryDialog = useCallback((opts: OpenOptions = {}) => setOptions(opts), []);
  const close = useCallback(() => setOptions(null), []);

  const saveCustomTag = (tag: string) => {
    const next = [...customTags, tag];
    setCustomTags(next);
    fetch("/api/user/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customTags: next }),
    }).catch(() => {});
  };

  const isEditing = !!options?.initialData?.id;

  return (
    <EntryDialogContext.Provider value={{ openEntryDialog }}>
      {children}

      <button
        type="button"
        className="fab"
        onClick={() => openEntryDialog()}
        aria-label="Log a film"
        aria-haspopup="dialog"
      >
        <Icon name="plus" size={26} />
      </button>

      {options && (
        <Modal
          title={options.title ?? (isEditing ? "Edit entry" : "Log a film")}
          onClose={close}
          size="lg"
          variant="sheet"
        >
          <AddEntryForm
            // Remount for each opening so the form starts fresh.
            key={options.initialData?.id ?? "new"}
            initialData={options.initialData}
            customTags={customTags}
            onCreateTag={saveCustomTag}
            onCancel={close}
            onSuccess={() => {
              options.onSaved?.();
              close();
              router.refresh();
            }}
          />
        </Modal>
      )}
    </EntryDialogContext.Provider>
  );
}
