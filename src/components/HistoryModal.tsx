import React from "react";
import {Clock, History, Plus, RotateCcw, ShieldCheck, Trash2} from "lucide-react";
import {Modal} from "./Modal";
import type {Doc, Snapshot} from "../lib/types";
import {countWords, excerptOf, formatFullDate} from "../lib/utils";

interface HistoryModalProps {
  doc: Doc;
  snapshots: Snapshot[];
  onRestore: (snapshot: Snapshot) => void;
  onDelete: (snapshotId: string) => void;
  onCreate: () => void;
  onClose: () => void;
}

const labelClass = (label: string): string => {
  if (label.includes("手动")) return "manual";
  if (label.includes("恢复")) return "restore";
  if (label.includes("复制") || label.includes("导出")) return "export";
  return "auto";
};

export const HistoryModal: React.FC<HistoryModalProps> = ({
  doc,
  snapshots,
  onRestore,
  onDelete,
  onCreate,
  onClose,
}) => {
  const list = snapshots.filter((s) => s.docId === doc.id).sort((a, b) => b.createdAt - a.createdAt);

  return (
    <Modal
      title={
        <span className="modal-title-row">
          <History size={18} /> 历史版本
        </span>
      }
      subtitle={`当前文章：${doc.title || "未命名文章"} · 最多保留 30 个版本`}
      onClose={onClose}
      width={740}
      className="history-modal"
      footer={
        <div className="modal-foot-row">
          <span className="modal-foot-note">
            <ShieldCheck size={14} /> 恢复某个版本前，会自动备份当前内容
          </span>
          <button type="button" className="primary-btn" onClick={onCreate}>
            <Plus size={15} /> 保存当前版本
          </button>
        </div>
      }
    >
      {list.length === 0 ? (
        <div className="history-empty">
          <div className="history-empty-icon">
            <Clock size={24} />
          </div>
          <div className="history-empty-title">还没有历史版本</div>
          <div className="history-empty-text">
            按 <kbd>Ctrl</kbd> + <kbd>S</kbd> 或点击上方按钮，可以随时为当前文章保存一个快照。之后也可以在这里一键恢复。
          </div>
          <button type="button" className="primary-btn" onClick={onCreate}>
            <Plus size={15} /> 保存第一个版本
          </button>
        </div>
      ) : (
        <div className="history-list">
          {list.map((snap, index) => {
            const stats = countWords(snap.content);
            return (
              <div className="history-item" key={snap.id}>
                <div className="history-timeline">
                  <span className={`history-dot ${index === 0 ? "latest" : ""}`} />
                  {index < list.length - 1 && <span className="history-line" />}
                </div>
                <div className="history-card">
                  <div className="history-card-head">
                    <div className="history-card-meta">
                      <span className={`history-label ${labelClass(snap.label)}`}>{snap.label}</span>
                      <span className="history-time">{formatFullDate(snap.createdAt)}</span>
                      {index === 0 && <span className="history-latest">最新</span>}
                    </div>
                    <div className="history-actions">
                      <button
                        type="button"
                        className="history-restore-btn"
                        onClick={() => onRestore(snap)}
                        title="恢复到这个版本"
                      >
                        <RotateCcw size={14} /> 恢复
                      </button>
                      <button
                        type="button"
                        className="history-delete-btn"
                        onClick={() => onDelete(snap.id)}
                        title="删除这个版本"
                        aria-label="删除这个版本"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="history-title">{snap.title || "未命名文章"}</div>
                  <div className="history-excerpt">{excerptOf(snap.content, 140) || "（空白内容）"}</div>
                  <div className="history-stats">
                    <span>{`${stats.words} 字`}</span>
                    <span>·</span>
                    <span>{`${stats.chars} 字符`}</span>
                    <span>·</span>
                    <span>{`${stats.lines} 行`}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
};
