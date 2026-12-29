import React, {useEffect, useMemo, useRef, useState} from "react";
import {
  AlertTriangle,
  Archive,
  Bold,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Code,
  Columns2,
  Copy,
  Download,
  Eraser,
  Eye,
  FileCode2,
  FileDown,
  FileImage,
  FilePlus2,
  FolderDown,
  Heading1,
  Heading2,
  Heading3,
  History,
  Image as ImageIcon,
  Info,
  Italic,
  Keyboard,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Loader2,
  Maximize2,
  Minus,
  Monitor,
  Moon,
  Palette,
  PanelLeft,
  PenLine,
  Printer,
  Quote,
  RotateCcw,
  Save,
  Search,
  Settings as SettingsIcon,
  Sigma,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Strikethrough,
  Sun,
  Table2,
  Upload,
} from "lucide-react";
import type {LucideIcon} from "lucide-react";
import {Brand} from "./Brand";
import type {AppActions} from "../lib/actions";
import type {Doc, Settings} from "../lib/types";
import type {Theme} from "../lib/themes";

type SaveStatus = "saved" | "saving" | "unsaved" | "error";

interface Entry {
  divider?: boolean;
  label?: string;
  icon?: LucideIcon;
  shortcut?: string;
  hint?: string;
  onClick?: () => void;
  checked?: boolean;
  disabled?: boolean;
  danger?: boolean;
}

interface MenuDef {
  id: string;
  label: string;
  alignRight?: boolean;
  items: Entry[];
}

interface TopBarProps {
  activeDoc: Doc | null;
  settings: Settings;
  theme: Theme;
  saveStatus: SaveStatus;
  focusMode: boolean;
  copying: boolean;
  sidebarOpen: boolean;
  actions: AppActions;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeDoc,
  settings,
  theme,
  saveStatus,
  focusMode,
  copying,
  sidebarOpen,
  actions,
}) => {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  const menus = useMemo<MenuDef[]>(() => {
    const f = actions.runFormat;
    return [
      {
        id: "file",
        label: "文件",
        items: [
          {label: "新建文章", icon: FilePlus2, onClick: actions.newDoc},
          {divider: true},
          {label: "导入 Markdown", icon: Upload, hint: ".md / .txt", onClick: actions.importMarkdown},
          {label: "导出 Markdown", icon: FileDown, hint: ".md", onClick: actions.exportMarkdown},
          {label: "导出 HTML", icon: FileCode2, hint: ".html", onClick: actions.exportHtml},
          {label: "导出 PDF", icon: Printer, hint: "打印", onClick: actions.exportPdf},
          {label: "导出长图", icon: FileImage, hint: ".png", onClick: actions.exportPng},
          {divider: true},
          {label: "导出全部备份", icon: Archive, hint: ".json", onClick: actions.exportBackup},
          {label: "导入备份", icon: FolderDown, onClick: actions.importBackup},
        ],
      },
      {
        id: "format",
        label: "格式",
        items: [
          {label: "一级标题", icon: Heading1, onClick: () => f("h1")},
          {label: "二级标题", icon: Heading2, onClick: () => f("h2")},
          {label: "三级标题", icon: Heading3, onClick: () => f("h3")},
          {divider: true},
          {label: "粗体", icon: Bold, shortcut: "Ctrl B", onClick: () => f("bold")},
          {label: "斜体", icon: Italic, shortcut: "Ctrl I", onClick: () => f("italic")},
          {label: "删除线", icon: Strikethrough, shortcut: "Ctrl ⇧ X", onClick: () => f("strike")},
          {label: "行内代码", icon: Code, shortcut: "Ctrl E", onClick: () => f("inlineCode")},
          {label: "代码块", icon: FileCode2, onClick: () => f("codeBlock")},
          {label: "引用", icon: Quote, onClick: () => f("quote")},
          {divider: true},
          {label: "无序列表", icon: List, onClick: () => f("ul")},
          {label: "有序列表", icon: ListOrdered, onClick: () => f("ol")},
          {label: "任务清单", icon: ListChecks, onClick: () => f("task")},
          {divider: true},
          {label: "链接", icon: Link2, shortcut: "Ctrl K", onClick: () => f("link")},
          {label: "图片", icon: ImageIcon, onClick: actions.pickImage},
          {label: "表格", icon: Table2, onClick: () => f("table")},
          {label: "数学公式", icon: Sigma, onClick: () => f("math")},
          {label: "目录", icon: List, onClick: () => f("toc")},
          {label: "注音", icon: Sparkles, onClick: () => f("ruby")},
          {label: "分割线", icon: Minus, onClick: () => f("hr")},
        ],
      },
      {
        id: "theme",
        label: "主题",
        items: [
          {label: "打开主题库…", icon: Palette, hint: theme.name, onClick: actions.openTheme},
          {divider: true},
          {label: "样式与自定义 CSS…", icon: SlidersHorizontal, onClick: actions.openStyle},
          {
            label: "重置当前主题自定义样式",
            icon: Eraser,
            disabled: !activeDoc?.customCss?.trim(),
            onClick: actions.resetThemeStyle,
          },
        ],
      },
      {
        id: "style",
        label: "样式",
        items: [
          {label: "排版微调…", icon: SlidersHorizontal, hint: `${settings.fontSize}px`, onClick: actions.openStyle},
          {label: "自定义 CSS…", icon: Code, onClick: actions.openStyle},
          {divider: true},
          {
            label: "重置自定义 CSS",
            icon: RotateCcw,
            disabled: !activeDoc?.customCss?.trim(),
            onClick: actions.resetThemeStyle,
          },
        ],
      },
      {
        id: "function",
        label: "功能",
        items: [
          {label: "查找替换", icon: Search, shortcut: "Ctrl F", onClick: actions.openFind},
          {label: "保存历史版本", icon: Save, shortcut: "Ctrl S", onClick: actions.saveSnapshot},
          {label: "历史版本…", icon: History, onClick: actions.openHistory},
          {divider: true},
          {
            label: "微信外链转脚注",
            icon: Link2,
            checked: settings.linkToFootnote,
            onClick: actions.toggleLinkToFootnote,
          },
          {
            label: "同步滚动",
            icon: Columns2,
            checked: settings.syncScroll,
            onClick: actions.toggleSyncScroll,
          },
        ],
      },
      {
        id: "view",
        label: "查看",
        items: [
          {label: "编辑 + 预览", icon: Columns2, checked: settings.viewMode === "split", onClick: () => actions.setViewMode("split")},
          {label: "仅编辑", icon: PenLine, checked: settings.viewMode === "editor", onClick: () => actions.setViewMode("editor")},
          {label: "仅预览", icon: Eye, checked: settings.viewMode === "preview", onClick: () => actions.setViewMode("preview")},
          {divider: true},
          {
            label: "手机宽度预览",
            icon: Smartphone,
            checked: settings.previewWidth === "phone",
            onClick: () => actions.setPreviewWidth("phone"),
          },
          {
            label: "宽屏宽度预览",
            icon: Monitor,
            checked: settings.previewWidth === "wide",
            onClick: () => actions.setPreviewWidth("wide"),
          },
          {divider: true},
          {label: "全屏预览", icon: Maximize2, onClick: actions.toggleFullPreview},
          {label: "专注模式", icon: Sparkles, checked: focusMode, onClick: actions.toggleFocus},
          {
            label: sidebarOpen ? "隐藏侧栏" : "显示侧栏",
            icon: PanelLeft,
            onClick: actions.toggleSidebar,
          },
        ],
      },
      {
        id: "settings",
        label: "设置",
        alignRight: true,
        items: [
          {label: "打开设置…", icon: SettingsIcon, onClick: actions.openSettings},
          {divider: true},
          {
            label: "浅色外观",
            icon: Sun,
            checked: settings.appearance === "light",
            onClick: () => actions.updateSettings({appearance: "light"}),
          },
          {
            label: "深色外观",
            icon: Moon,
            checked: settings.appearance === "dark",
            onClick: () => actions.updateSettings({appearance: "dark"}),
          },
          ...(actions.isDesktop
            ? []
            : ([
                {divider: true},
                {
                  label: "安装到桌面",
                  icon: Download,
                  hint: actions.canInstall ? "可用" : "浏览器菜单",
                  onClick: actions.installApp,
                },
              ] as Entry[])),
        ],
      },
      {
        id: "help",
        label: "帮助",
        alignRight: true,
        items: [
          {label: "使用指南", icon: BookOpen, onClick: () => actions.openHelp("guide")},
          {label: "快捷键", icon: Keyboard, onClick: () => actions.openHelp("shortcuts")},
          {label: "关于 浩Nice", icon: Info, onClick: () => actions.openHelp("about")},
          ...(actions.isDesktop
            ? []
            : ([
                {divider: true},
                {label: "安装到桌面", icon: Download, onClick: actions.installApp},
              ] as Entry[])),
        ],
      },
    ];
  }, [actions, activeDoc?.customCss, focusMode, settings, sidebarOpen, theme.name]);

  const statusView =
    saveStatus === "saving" ? (
      <>
        <Loader2 size={14} className="spin" />
        <span>正在保存…</span>
      </>
    ) : saveStatus === "error" ? (
      <>
        <AlertTriangle size={14} />
        <span>保存失败</span>
      </>
    ) : saveStatus === "unsaved" ? (
      <>
        <CircleAlert size={14} />
        <span>自动保存已关闭</span>
      </>
    ) : (
      <>
        <CheckCircle2 size={14} />
        <span>已保存到本地</span>
      </>
    );

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn topbar-sidebar-btn"
          onClick={actions.toggleSidebar}
          title={sidebarOpen ? "隐藏侧栏" : "显示侧栏"}
          aria-label={sidebarOpen ? "隐藏侧栏" : "显示侧栏"}
        >
          <PanelLeft size={18} />
        </button>
        <Brand />
        <div className="main-menu" ref={navRef} role="menubar" aria-label="主菜单">
          {menus.map((menu) => (
            <div className="menu-root" key={menu.id} data-menu-id={menu.id}>
              <button
                type="button"
                className={`menu-trigger ${openMenu === menu.id ? "open" : ""}`}
                onClick={() => setOpenMenu(openMenu === menu.id ? null : menu.id)}
                aria-haspopup="menu"
                aria-expanded={openMenu === menu.id}
              >
                {menu.label}
              </button>
              {openMenu === menu.id && (
                <div className={`menu-dropdown ${menu.alignRight ? "align-right" : ""}`} role="menu">
                  {menu.items.map((entry, index) =>
                    entry.divider ? (
                      <div className="menu-divider" key={`div-${index}`} />
                    ) : (
                      <button
                        type="button"
                        key={entry.label}
                        className={`menu-item ${entry.checked ? "checked" : ""} ${entry.danger ? "danger" : ""}`}
                        disabled={entry.disabled}
                        role="menuitem"
                        onClick={() => {
                          setOpenMenu(null);
                          entry.onClick?.();
                        }}
                      >
                        <span className="menu-item-icon">
                          {entry.checked ? (
                            <Check size={15} strokeWidth={2.4} />
                          ) : entry.icon ? (
                            <entry.icon size={15} />
                          ) : null}
                        </span>
                        <span className="menu-item-label">{entry.label}</span>
                        {entry.shortcut && <span className="menu-item-shortcut">{entry.shortcut}</span>}
                        {!entry.shortcut && entry.hint && <span className="menu-item-hint">{entry.hint}</span>}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="topbar-right">
        <div className={`save-chip save-${saveStatus}`} title="所有文章仅保存在本机">
          {statusView}
        </div>
        <button
          type="button"
          className="theme-chip"
          onClick={actions.openTheme}
          title={`当前主题：${theme.name}，点击切换`}
        >
          <span className="theme-dot" style={{backgroundColor: theme.accent}} />
          <span className="theme-chip-name">{theme.name}</span>
          <ChevronDown size={13} />
        </button>
        <button
          type="button"
          className={`primary-btn copy-btn ${copying ? "is-loading" : ""}`}
          onClick={actions.copyWechat}
          disabled={copying}
          title="将当前排版复制到剪贴板，可直接粘贴到微信公众号编辑器"
        >
          {copying ? <Loader2 size={16} className="spin" /> : <Copy size={16} />}
          <span>{copying ? "正在排版…" : "复制到公众号"}</span>
        </button>
      </div>
    </header>
  );
};
