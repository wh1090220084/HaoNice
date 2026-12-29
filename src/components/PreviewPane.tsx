import React, {useEffect, useRef} from "react";
import type {CSSProperties} from "react";
import type {EditorView} from "@codemirror/view";
import {ChevronDown, Maximize2, Monitor, Palette, PenLine, Smartphone, Sparkles} from "lucide-react";
import type {AppActions} from "../lib/actions";
import type {Doc, Settings} from "../lib/types";
import type {Theme} from "../lib/themes";
import {copyPlainText} from "../lib/utils";

interface PreviewPaneProps {
  doc: Doc;
  settings: Settings;
  actions: AppActions;
  renderedHtml: string;
  theme: Theme;
  editorRef: React.MutableRefObject<EditorView | null>;
}

export const PreviewPane: React.FC<PreviewPaneProps> = ({
  doc,
  settings,
  actions,
  renderedHtml,
  theme,
  editorRef,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // 编辑区与预览区同步滚动
  useEffect(() => {
    if (!settings.syncScroll) return;
    let cleanup: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      const preview = scrollRef.current;
      const view = editorRef.current;
      if (!preview || !view) return;
      const editor = view.scrollDOM;
      let lock: "editor" | "preview" | null = null;
      let releaseTimer: number | undefined;
      const release = () => {
        window.clearTimeout(releaseTimer);
        releaseTimer = window.setTimeout(() => {
          lock = null;
        }, 70);
      };
      const onEditorScroll = () => {
        if (lock === "preview") return;
        lock = "editor";
        const maxE = editor.scrollHeight - editor.clientHeight;
        const maxP = preview.scrollHeight - preview.clientHeight;
        if (maxE > 0 && maxP > 0) {
          preview.scrollTop = (editor.scrollTop / maxE) * maxP;
        }
        release();
      };
      const onPreviewScroll = () => {
        if (lock === "editor") return;
        lock = "preview";
        const maxE = editor.scrollHeight - editor.clientHeight;
        const maxP = preview.scrollHeight - preview.clientHeight;
        if (maxE > 0 && maxP > 0) {
          editor.scrollTop = (preview.scrollTop / maxP) * maxE;
        }
        release();
      };
      editor.addEventListener("scroll", onEditorScroll, {passive: true});
      preview.addEventListener("scroll", onPreviewScroll, {passive: true});
      cleanup = () => {
        window.clearTimeout(releaseTimer);
        editor.removeEventListener("scroll", onEditorScroll);
        preview.removeEventListener("scroll", onPreviewScroll);
      };
    }, 80);
    return () => {
      window.clearTimeout(timer);
      cleanup?.();
    };
  }, [settings.syncScroll, settings.viewMode, doc.id, editorRef]);

  const handlePreviewClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const copyBtn = target.closest(".code-copy") as HTMLButtonElement | null;
    if (copyBtn) {
      const block = copyBtn.closest(".code-block");
      const code = block?.querySelector("pre code")?.textContent || "";
      const ok = await copyPlainText(code);
      if (ok) {
        const old = copyBtn.textContent;
        copyBtn.textContent = "已复制";
        window.setTimeout(() => {
          copyBtn.textContent = old || "复制";
        }, 1400);
      }
      return;
    }
    const anchor = target.closest('a[href^="#"]') as HTMLAnchorElement | null;
    if (anchor) {
      e.preventDefault();
      const id = anchor.getAttribute("href")?.slice(1);
      if (!id) return;
      const el = scrollRef.current?.querySelector(`#${CSS.escape(id)}`) as HTMLElement | null;
      if (el && scrollRef.current) {
        const top = el.offsetTop - 24;
        scrollRef.current.scrollTo({top, behavior: "smooth"});
      }
    }
  };

  const isEmpty = doc.content.trim().length === 0;
  const contentStyle = {
    "--nice-font-size": `${settings.fontSize}px`,
    "--nice-line-height": settings.lineHeight,
  } as CSSProperties;

  return (
    <section className="preview-pane" aria-label="公众号实时预览">
      <div className="preview-toolbar">
        <div className="preview-title">
          <span className="live-dot" />
          <span>实时预览</span>
          <span className="preview-sub">公众号效果</span>
        </div>
        <div className="preview-actions">
          <button
            type="button"
            className="preview-theme-chip"
            onClick={actions.openTheme}
            title="切换主题"
          >
            <span className="theme-dot" style={{backgroundColor: theme.accent}} />
            <span>{theme.name}</span>
            <ChevronDown size={12} />
          </button>
          <div className="device-toggle" role="group" aria-label="预览宽度">
            <button
              type="button"
              className={settings.previewWidth === "phone" ? "active" : ""}
              onClick={() => actions.setPreviewWidth("phone")}
              title="手机宽度（约 390px）"
              aria-label="手机宽度预览"
            >
              <Smartphone size={14} />
            </button>
            <button
              type="button"
              className={settings.previewWidth === "wide" ? "active" : ""}
              onClick={() => actions.setPreviewWidth("wide")}
              title="宽屏宽度（约 560px）"
              aria-label="宽屏宽度预览"
            >
              <Monitor size={14} />
            </button>
          </div>
          <button
            type="button"
            className="icon-btn preview-full-btn"
            onClick={actions.toggleFullPreview}
            title="全屏预览"
            aria-label="全屏预览"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>

      <div className="preview-scroll" ref={scrollRef}>
        <div className="preview-canvas">
          <div className={`preview-paper paper-${settings.previewWidth}`}>
            {isEmpty ? (
              <div className="preview-empty">
                <div className="preview-empty-icon">
                  <PenLine size={24} />
                </div>
                <div className="preview-empty-title">开始你的创作</div>
                <div className="preview-empty-text">
                  在左侧写下 Markdown，这里会实时呈现公众号排版效果。
                </div>
                <div className="preview-empty-actions">
                  <button type="button" className="ghost-btn" onClick={actions.openTheme}>
                    <Palette size={14} /> 挑选主题
                  </button>
                  <button type="button" className="ghost-btn" onClick={() => actions.openHelp("guide")}>
                    <Sparkles size={14} /> 使用指南
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="nice-content"
                data-theme={doc.themeId}
                data-code-theme={settings.codeTheme}
                style={contentStyle}
                onClick={handlePreviewClick}
                dangerouslySetInnerHTML={{__html: renderedHtml}}
              />
            )}
          </div>
          {!isEmpty && (
            <div className="preview-end-note">
              <span>{`已按 ${settings.previewWidth === "phone" ? "手机" : "宽屏"} 宽度预览`}</span>
              <span className="preview-end-dot">·</span>
              <span>点击右上角复制到公众号</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
