import React from "react";
import {AlertTriangle, Trash2} from "lucide-react";
import {Modal} from "./Modal";

interface ConfirmModalProps {
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  icon?: React.ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  message,
  confirmLabel = "确认",
  cancelLabel = "取消",
  tone = "danger",
  icon,
  onConfirm,
  onClose,
}) => {
  return (
    <Modal
      title={title}
      onClose={onClose}
      width={460}
      footer={
        <div className="modal-foot-row">
          <span />
          <div className="modal-foot-buttons">
            <button type="button" className="ghost-btn" onClick={onClose}>
              {cancelLabel}
            </button>
            <button
              type="button"
              className={tone === "danger" ? "danger-solid-btn" : "primary-btn"}
              onClick={() => {
                onConfirm();
              }}
              autoFocus
            >
              {tone === "danger" ? <Trash2 size={15} /> : null}
              {confirmLabel}
            </button>
          </div>
        </div>
      }
    >
      <div className="confirm-body">
        <div className={`confirm-icon ${tone}`}>{icon || <AlertTriangle size={22} />}</div>
        <div className="confirm-message">{message}</div>
      </div>
    </Modal>
  );
};
