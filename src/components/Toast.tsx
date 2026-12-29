import React, {useEffect} from "react";
import {createPortal} from "react-dom";
import {AlertTriangle, CheckCircle2, Info, X} from "lucide-react";

export type ToastTone = "success" | "info" | "warning" | "error";

export interface ToastData {
  id: number;
  message: string;
  tone: ToastTone;
}

export const Toast: React.FC<{toast: ToastData | null; onClose: () => void}> = ({toast, onClose}) => {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onClose, toast.tone === "warning" || toast.tone === "error" ? 4600 : 2800);
    return () => window.clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  const Icon =
    toast.tone === "success" ? CheckCircle2 : toast.tone === "info" ? Info : AlertTriangle;
  return createPortal(
    <div className={`toast toast-${toast.tone}`} role="status" aria-live="polite" key={toast.id}>
      <Icon size={17} className="toast-icon" />
      <span className="toast-message">{toast.message}</span>
      <button className="toast-close" onClick={onClose} aria-label="关闭提示" type="button">
        <X size={14} />
      </button>
    </div>,
    document.body
  );
};
