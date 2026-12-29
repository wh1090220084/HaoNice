import React, {useEffect, useState} from "react";
import {
  BookOpen,
  CheckCircle2,
  CloudOff,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Info,
  Keyboard,
  Link2,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type {LucideIcon} from "lucide-react";
import {Modal} from "./Modal";
import {BrandMark} from "./Brand";
import type {HelpTab} from "../lib/actions";
import {THEMES} from "../lib/themes";

interface HelpModalProps {
  initialTab?: HelpTab;
  canInstall: boolean;
  onInstall: () => void;
  isDesktop?: boolean;
  onClose: () => void;
}

const GUIDE_STEPS = [
  {
    icon: FileText,
    title: "写下 Markdown",
    desc: "在左侧编辑区直接写作，工具栏和快捷键可以快速插入标题、列表、代码块、公式与表格。",
    accent: "#3b82f6",
  },
  {
    icon: Palette,
    title: "选择主题",
    desc: `点击「主题」浏览 ${THEMES.length} 套公众号主题，选中的样式会立即应用到右侧预览。`,
    accent: "#ef6f60",
  },
  {
    icon: SlidersHorizontal,
    title: "微调排版",
    desc: "在「样式」里调整字号、行高与代码高亮，也可以用自定义 CSS 做更精细的控制。",
    accent: "#8b5cf6",
  },
  {
    icon: Copy,
    title: "复制到公众号",
    desc: "点击右上角「复制到公众号」，样式会被转换成内联样式。到公众号后台粘贴即可保留排版。",
    accent: "#10b981",
  },
];

const SHORTCUTS: {group: string; rows: {keys: string[]; desc: string}[]}[] = [
  {
    group: "文档与历史",
    rows: [
      {keys: ["Ctrl", "S"], desc: "立即保存当前文章并创建一个历史版本"},
      {keys: ["Ctrl", "F"], desc: "打开查找替换栏"},
      {keys: ["Esc"], desc: "关闭查找栏或当前弹窗"},
    ],
  },
  {
    group: "文本格式",
    rows: [
      {keys: ["Ctrl", "B"], desc: "粗体：包裹或取消选中文本"},
      {keys: ["Ctrl", "I"], desc: "斜体"},
      {keys: ["Ctrl", "E"], desc: "行内代码"},
      {keys: ["Ctrl", "Shift", "X"], desc: "删除线"},
      {keys: ["Ctrl", "K"], desc: "插入链接并选中地址"},
    ],
  },
  {
    group: "编辑与查找",
    rows: [
      {keys: ["Ctrl", "Z"], desc: "撤销上一步"},
      {keys: ["Ctrl", "Y"], desc: "重做"},
      {keys: ["Tab"], desc: "在编辑器中缩进"},
      {keys: ["Enter"], desc: "查找栏中跳到下一个匹配项"},
      {keys: ["Shift", "Enter"], desc: "查找栏中跳到上一个匹配项"},
    ],
  },
];

export const HelpModal: React.FC<HelpModalProps> = ({initialTab = "guide", canInstall, onInstall, isDesktop, onClose}) => {
  const [tab, setTab] = useState<HelpTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const tabs: {key: HelpTab; label: string; icon: LucideIcon}[] = [
    {key: "guide", label: "快速上手", icon: BookOpen},
    {key: "shortcuts", label: "快捷键", icon: Keyboard},
    {key: "about", label: "关于", icon: Info},
  ];

  return (
    <Modal
      title="帮助中心"
      subtitle="几分钟了解 浩Nice 本地版的完整工作流。"
      onClose={onClose}
      width={820}
      className="help-modal"
    >
      <div className="help-tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`help-tab ${tab === t.key ? "active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {tab === "guide" && (
        <div className="help-guide">
          <div className="help-hero">
            <div className="help-hero-text">
              <div className="help-hero-kicker">LOCAL-FIRST MARKDOWN EDITOR</div>
              <div className="help-hero-title">专注写作，排版交给 浩Nice</div>
              <div className="help-hero-desc">
                不需要登录、不需要联网。四步完成一篇公众号文章的排版，所有内容只保存在你的电脑里。
              </div>
            </div>
            <div className="help-hero-art">
              <span className="hero-chip chip-a"># 标题</span>
              <span className="hero-chip chip-b">**粗体**</span>
              <span className="hero-chip chip-c">`代码`</span>
              <span className="hero-chip chip-d">$E=mc^2$</span>
            </div>
          </div>

          <div className="guide-steps">
            {GUIDE_STEPS.map((step, i) => (
              <div className="guide-step" key={step.title}>
                <div className="guide-step-num" style={{backgroundColor: `${step.accent}16`, color: step.accent}}>
                  <step.icon size={18} />
                </div>
                <div className="guide-step-body">
                  <div className="guide-step-title">
                    <span className="guide-step-index">0{i + 1}</span>
                    {step.title}
                  </div>
                  <div className="guide-step-desc">{step.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="guide-tips">
            <div className="guide-tips-title">
              <Sparkles size={16} /> 复制到公众号的小贴士
            </div>
            <ul>
              <li>
                <Link2 size={14} />
                <span>
                  公众号正文中的外部链接无法直接点击。开启「功能 → 微信外链转脚注」后，外链会自动变成文末的参考链接。
                </span>
              </li>
              <li>
                <ImageIcon size={14} />
                <span>
                  直接粘贴的本地图片会以 Base64 形式保存，适合本地预览与导出。复制到公众号时，建议把图片先上传到公众号素材库或图床，再替换为网络地址。
                </span>
              </li>
              <li>
                <CheckCircle2 size={14} />
                <span>
                  代码块、数学公式、表格、任务清单都已经过内联样式处理，粘贴到公众号编辑器后请选择「保留格式」。
                </span>
              </li>
              <li>
                <ShieldCheck size={14} />
                <span>
                  文章、主题偏好和历史版本保存在本机应用的本地数据库中。更换设备、卸载应用或清除应用数据会删除这些内容，建议定期在「文件」菜单导出备份。
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {tab === "shortcuts" && (
        <div className="help-shortcuts">
          <div className="shortcut-note">
            <Keyboard size={16} /> Windows / Linux 使用 <kbd>Ctrl</kbd>，macOS 请对应使用 <kbd>⌘</kbd>。
          </div>
          <div className="shortcut-groups">
            {SHORTCUTS.map((group) => (
              <div className="shortcut-group" key={group.group}>
                <div className="shortcut-group-title">{group.group}</div>
                <div className="shortcut-table">
                  {group.rows.map((row) => (
                    <div className="shortcut-row" key={row.desc}>
                      <div className="shortcut-keys">
                        {row.keys.map((k, i) => (
                          <React.Fragment key={k}>
                            {i > 0 && <span className="shortcut-plus">+</span>}
                            <kbd>{k}</kbd>
                          </React.Fragment>
                        ))}
                      </div>
                      <div className="shortcut-desc">{row.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "about" && (
        <div className="about-panel help-about">
          <div className="about-brand">
            <BrandMark size={52} />
            <div>
              <div className="about-name">浩Nice 本地版</div>
              <div className="about-version">Version 1.3.0 · 让 Markdown 排版变 Nice</div>
            </div>
          </div>
          <p className="about-desc">
            这是一个参照 mdnice 编辑体验实现的本地优先版本。保留 Markdown 实时预览、{THEMES.length} 套公众号主题、样式微调、
            一键复制到公众号、导出与历史版本等核心能力，同时去掉登录与云端依赖，打开即用、断网可用。
          </p>
          <div className="about-features">
            <span><CloudOff size={14} /> 无需登录</span>
            <span><ShieldCheck size={14} /> 数据留在本机</span>
            <span><Palette size={14} /> {THEMES.length} 套主题</span>
            <span><Copy size={14} /> 内联样式复制</span>
            <span><Download size={14} /> MD / HTML / PDF / 长图</span>
          </div>
          <div className="about-actions">
            {isDesktop ? (
              <div className="desktop-badge">
                <CheckCircle2 size={15} /> 当前正以桌面版运行
              </div>
            ) : (
              <button type="button" className="primary-btn" onClick={onInstall}>
                <Download size={15} /> {canInstall ? "安装到桌面" : "如何安装到桌面"}
              </button>
            )}
          </div>
          <div className="about-credit">
            主题名称、封面与灵感参考自 mdnice 社区公开主题，版权归原作者所有。本软件为本地个人写作与排版工具。
          </div>
        </div>
      )}
    </Modal>
  );
};
