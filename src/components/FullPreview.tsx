import {backgroundStyle} from "../lib/background";
import React, {useEffect} from "react";
import {createPortal} from "react-dom";
import type {CSSProperties} from "react";
import {Copy, X} from "lucide-react";
import type {AppActions} from "../lib/actions";
import type {Doc, Settings} from "../lib/types";
import type {Theme} from "../lib/themes";

interface FullPreviewProps {
  doc: Doc;
  settings: Settings;
  renderedHtml: string;
  theme: Theme;
  actions: AppActions;
  onClose: () => void;
}

export const FullPreview: React.FC<FullPreviewProps> = ({doc, settings, renderedHtml, theme, actions, onClose}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const style = {
    ...backgroundStyle(doc.themeId,settings.backgrounds?.[doc.themeId]),
    "--nice-font-size": `${settings.fontSize}px`,
    "--nice-line-height": settings.lineHeight,
  } as CSSProperties;

  return createPortal(
    <div className="full-preview-overlay" role="dialog" aria-modal="true" aria-label="全屏预览">
      <div className="full-preview-toolbar">
        <div className="full-preview-title">
          <span className="live-dot" />
          <span className="full-preview-doc-title">{doc.title || "未命名文章"}</span>
          <span className="full-preview-theme">
            <i style={{backgroundColor: theme.accent}} /> {theme.name}
          </span>
        </div>
        <div className="full-preview-actions">
          <button type="button" className="ghost-btn" onClick={actions.openTheme}>
            切换主题
          </button>
          <button type="button" className="primary-btn" onClick={actions.copyWechat}>
            <Copy size={15} /> 复制到公众号
          </button>
          <button type="button" className="icon-btn full-preview-close" onClick={onClose} aria-label="关闭全屏预览">
            <X size={19} />
          </button>
        </div>
      </div>
      <div className="full-preview-scroll">
        <div className="full-preview-paper">
          <div
            className="nice-content"
            data-theme={doc.themeId}
            data-code-theme={settings.codeTheme}
            style={style}
            dangerouslySetInnerHTML={{__html: renderedHtml}}
          />
        </div>
        <div className="full-preview-hint">按 Esc 退出全屏预览</div>
      </div>
    </div>,
    document.body
  );
};
