import React, {useEffect, useRef, useState} from "react";
import {Check, Code2, Palette, RotateCcw, SlidersHorizontal, Sparkles} from "lucide-react";
import {DesignStudio} from "./DesignStudio";
import {block, designCss, readDesign} from "../lib/design";
import {Modal} from "./Modal";
import type {Doc, Settings} from "../lib/types";
import {CODE_THEMES, type Theme} from "../lib/themes";

interface StyleModalProps {
  doc: Doc;
  settings: Settings;
  theme: Theme;
  onChangeCustomCss: (css: string) => void;
  onUpdateSettings: (patch: Partial<Settings>) => void;
  onNotify: (message: string, tone?: "success" | "info" | "warning" | "error") => void;
  onClose: () => void;
}

const CSS_PRESETS: {label: string; css: string}[] = [
  {label: "标题居中", css: ".nice-content h1, .nice-content h2 { text-align: center; }"},
  {label: "正文首行缩进", css: ".nice-content p { text-indent: 2em; }"},
  {label: "更宽松的段距", css: ".nice-content p { margin-bottom: 1.35em; }"},
  {label: "圆角图片", css: ".nice-content img { border-radius: 14px; }"},
  {label: "引用卡片化", css: ".nice-content blockquote { border-radius: 10px; border-left-width: 5px; }"},
];

export const StyleModal: React.FC<StyleModalProps> = ({
  doc,
  settings,
  theme,
  onChangeCustomCss,
  onUpdateSettings,
  onNotify,
  onClose,
}) => {
  const en = settings.language === "en";
  const [design, setDesign] = useState(() => readDesign(doc.customCss || ""));
  const [css, setCss] = useState(() => design ? (doc.customCss || "").replace(block,"").trimEnd() : doc.customCss || "");
  const combined = design ? [css.trimEnd(),designCss(design)].filter(Boolean).join("\n\n") : css;
  const cssRef = useRef(css);
  cssRef.current = combined;

  // 输入停顿后实时应用
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if ((doc.customCss || "") !== combined) onChangeCustomCss(combined);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [combined, doc.customCss, onChangeCustomCss]);

  const handleClose = () => {
    if ((doc.customCss || "") !== cssRef.current) onChangeCustomCss(cssRef.current);
    onClose();
  };

  const handleResetCss = () => {
    setCss("");
    onChangeCustomCss(design ? designCss(design) : "");
    onNotify("已重置当前文章的自定义 CSS", "info");
  };

  const handleResetAll = () => {
    onUpdateSettings({
      fontSize: 16,
      lineHeight: 1.8,
      codeTheme: "atom-dark",
      macCode: true,
      showImgName: false,
      previewWidth: "phone",
    });
    onNotify("已恢复默认排版参数", "info");
  };

  const addPreset = (snippet: string) => {
    setCss((prev) => {
      const base = prev.trimEnd();
      if (base.includes(snippet)) return prev;
      return base ? `${base}\n\n${snippet}` : snippet;
    });
  };

  return (
    <Modal
      title={
        <span className="modal-title-row">
          <SlidersHorizontal size={18} /> 样式与排版
        </span>
      }
      subtitle="调整会实时作用于当前文章，并一起进入公众号复制结果。"
      onClose={handleClose}
      width={820}
      className="style-modal"
      footer={
        <div className="modal-foot-row">
          <button type="button" className="ghost-btn" onClick={handleResetAll}>
            <RotateCcw size={14} /> 恢复默认排版
          </button>
          <button type="button" className="primary-btn" onClick={handleClose}>
            完成
          </button>
        </div>
      }
    >
      <DesignStudio current={design} settings={settings} update={onUpdateSettings} apply={setDesign}/>
      <div className="style-current-theme">
        <img src={theme.cover} alt="" className="style-theme-thumb" />
        <div className="style-theme-info">
          <div className="style-theme-label">
            <Palette size={14} /> 当前主题
          </div>
          <div className="style-theme-name">
            {theme.name}
            <span>by {theme.author}</span>
          </div>
          <div className="style-theme-desc">{theme.description}</div>
        </div>
        <div className="style-theme-accent" style={{backgroundColor: theme.accent}} />
      </div>

      <div className="style-section">
        <div className="style-section-title">排版参数</div>
        <div className="style-grid">
          <div className="style-field">
            <div className="style-field-head">
              <label htmlFor="font-size-range">正文字号</label>
              <span className="style-value">{settings.fontSize} px</span>
            </div>
            <input
              id="font-size-range"
              type="range"
              min={14}
              max={19}
              step={1}
              value={settings.fontSize}
              onChange={(e) => onUpdateSettings({fontSize: Number(e.target.value)})}
            />
            <div className="range-scale">
              <span>14 紧凑</span>
              <span>19 大号</span>
            </div>
          </div>
          <div className="style-field">
            <div className="style-field-head">
              <label htmlFor="line-height-range">正文行高</label>
              <span className="style-value">{settings.lineHeight.toFixed(2)}</span>
            </div>
            <input
              id="line-height-range"
              type="range"
              min={1.5}
              max={2.1}
              step={0.05}
              value={settings.lineHeight}
              onChange={(e) => onUpdateSettings({lineHeight: Number(e.target.value)})}
            />
            <div className="range-scale">
              <span>1.50 紧凑</span>
              <span>2.10 舒展</span>
            </div>
          </div>
        </div>

        <div className="style-options-row">
          <div className="style-switch-row">
            <div>
              <div className="style-option-title">Mac 风格代码栏</div>
              <div className="style-option-desc">在代码块顶部显示红黄绿圆点与语言标签</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.macCode}
              className={`switch ${settings.macCode ? "on" : ""}`}
              onClick={() => onUpdateSettings({macCode: !settings.macCode})}
            >
              <span />
            </button>
          </div>
          <div className="style-switch-row">
            <div>
              <div className="style-option-title">显示图片说明</div>
              <div className="style-option-desc">把图片的 alt 文字作为图注显示在图片下方</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showImgName}
              className={`switch ${settings.showImgName ? "on" : ""}`}
              onClick={() => onUpdateSettings({showImgName: !settings.showImgName})}
            >
              <span />
            </button>
          </div>
        </div>

        <div className="style-subsection-title">{en ? "WeChat copy" : "公众号复制"}</div>
        <div style={{display:"grid",gap:10}}>
          <label><input type="checkbox" checked={!!settings.reviewCopy || !!settings.mathImages}
            disabled={settings.mathImages} onChange={e => onUpdateSettings({reviewCopy:e.target.checked})}/>
            {en ? " Review images and tables before copying" : " 复制前检查图片与表格，模拟手机预览"}</label>
          <label><input type="checkbox" checked={!!settings.mathImages}
            onChange={e => onUpdateSettings({mathImages:e.target.checked})}/>
            {en ? " 3× PNG equations with review (text fallback)" : " 公式转 3 倍高清 PNG 并检查，转换失败时回退为文本"}</label>
        </div>
        <div className="style-subsection-title">代码高亮配色</div>
        <div className="code-theme-grid">
          {CODE_THEMES.map((ct) => {
            const active = settings.codeTheme === ct.id;
            return (
              <button
                key={ct.id}
                type="button"
                className={`code-theme-card ${active ? "active" : ""}`}
                onClick={() => onUpdateSettings({codeTheme: ct.id})}
              >
                <span className="code-theme-swatch" style={{backgroundColor: ct.background}}>
                  <i style={{backgroundColor: ct.foreground}} />
                  <i style={{backgroundColor: "#c678dd"}} />
                  <i style={{backgroundColor: "#98c379"}} />
                  {active && (
                    <span className="code-theme-check">
                      <Check size={11} strokeWidth={3} />
                    </span>
                  )}
                </span>
                <span className="code-theme-name">{ct.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="style-section">
        <div className="style-section-head">
          <div>
            <div className="style-section-title">
              <Code2 size={15} /> 自定义 CSS
              <span className="style-live-badge">
                <span className="live-dot" /> 实时生效
              </span>
            </div>
            <div className="style-section-desc">
              选择器请以 <code>.nice-content</code> 开头。自定义样式优先级高于主题，并会随文章一起复制到公众号。
            </div>
          </div>
          <button
            type="button"
            className="ghost-btn small"
            onClick={handleResetCss}
            disabled={!css.trim()}
          >
            <RotateCcw size={13} /> 重置 CSS
          </button>
        </div>

        <div className="css-presets">
          <span className="css-presets-label">
            <Sparkles size={13} /> 快捷片段
          </span>
          {CSS_PRESETS.map((p) => (
            <button type="button" key={p.label} className="preset-chip" onClick={() => addPreset(p.css)}>
              + {p.label}
            </button>
          ))}
        </div>

        <div className="css-editor-wrap">
          <div className="css-editor-bar">
            <span className="css-dot red" />
            <span className="css-dot yellow" />
            <span className="css-dot green" />
            <span className="css-editor-file">custom.css</span>
          </div>
          <textarea
            className="css-editor"
            value={css}
            onChange={(e) => setCss(e.target.value)}
            spellCheck={false}
            placeholder={
              settings.language === "en"
                ? `/* Example: make H2 centered with a theme color */\n.nice-content h2 {\n  color: #e8604c;\n  text-align: center;\n}`
                : `/* 示例：把二级标题改成主题色并居中 */\n.nice-content h2 {\n  color: #e8604c;\n  text-align: center;\n}`
            }
            aria-label="自定义 CSS"
          />
        </div>
      </div>
    </Modal>
  );
};
