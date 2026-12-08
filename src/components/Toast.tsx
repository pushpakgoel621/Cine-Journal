"use client";

import { createContext, useCallback, useContext, useRef, useState, ReactNode } from "react";
import Icon from "@/components/Icon";

type ToastType = "success" | "error" | "info";

interface ToastAction {
  label: string;
  onClick: () => void;
}

interface Toast {
  id: string;
  message: string;
  type: ToastType;
  action?: ToastAction;
}

interface ToastOptions {
  action?: ToastAction;
  /** How long it stays, in ms. */
  duration?: number;
  /** Runs when the toast goes away without its action being used. */
  onExpire?: () => void;
}

interface ToastContextType {
  addToast: (message: string, type?: ToastType, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

const ICONS = { success: "check", error: "alert", info: "info" } as const;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef(new Map<string, { timeout: ReturnType<typeof setTimeout>; onExpire?: () => void }>());

  const remove = useCallback((id: string, expired: boolean) => {
    const entry = timers.current.get(id);
    if (entry) {
      clearTimeout(entry.timeout);
      timers.current.delete(id);
      if (expired) entry.onExpire?.();
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, type: ToastType = "info", options: ToastOptions = {}) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, message, type, action: options.action }]);
      const timeout = setTimeout(() => remove(id, true), options.duration ?? 4000);
      timers.current.set(id, { timeout, onExpire: options.onExpire });
    },
    [remove]
  );

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="toast-container" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <Icon name={ICONS[toast.type]} size={18} className="toast-icon" />
            <span className="toast-message">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  toast.action!.onClick();
                  remove(toast.id, false);
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              className="toast-close"
              onClick={() => remove(toast.id, true)}
              aria-label="Dismiss"
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
