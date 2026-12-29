import React, {useState} from "react";
import {Modal} from "./Modal";
import type {Doc} from "../lib/types";

interface RenameModalProps {
  doc: Doc;
  onSave: (title: string) => void;
  onClose: () => void;
}

export const RenameModal: React.FC<RenameModalProps> = ({doc, onSave, onClose}) => {
  const [title, setTitle] = useState(doc.title || "");

  const submit = () => {
    const next = title.trim() || "未命名文章";
    onSave(next);
  };

  return (
    <Modal
      title="重命名文章"
      subtitle="修改后会立即保存到本地。"
      onClose={onClose}
      width={460}
      footer={
        <div className="modal-foot-row">
          <span />
          <div className="modal-foot-buttons">
            <button type="button" className="ghost-btn" onClick={onClose}>
              取消
            </button>
            <button type="button" className="primary-btn" onClick={submit}>
              保存
            </button>
          </div>
        </div>
      }
    >
      <label className="form-label" htmlFor="rename-doc-input">
        文章标题
      </label>
      <input
        id="rename-doc-input"
        className="text-input"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
        autoFocus
        maxLength={80}
        placeholder="输入文章标题"
      />
      <div className="form-hint">留空将使用「未命名文章」。</div>
    </Modal>
  );
};
