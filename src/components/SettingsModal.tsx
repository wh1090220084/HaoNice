import React, {useState} from "react";
import {
  Archive,
  Check,
  CloudOff,
  Database,
  Download,
  FileText,
  FolderDown,
  HardDrive,
  History,
  Info,
  Keyboard,
  Monitor,
  Moon,
  Palette,
  PenLine,
  Settings as SettingsIcon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";
import type {LucideIcon} from "lucide-react";
import {ExtensionCenter} from "./ExtensionCenter";
import {Modal} from "./Modal";
import {BrandMark} from "./Brand";
import type {Settings} from "../lib/types";
import {THEMES} from "../lib/themes";

interface SettingsModalProps {
  settings: Settings;
  docsCount: number;
  snapshotsCount: number;
  canInstall: boolean;
  onUpdateSettings: (patch: Partial<Settings>) => void;
  onExportBackup: () => void;
  onImportBackup: () => void;
  onClearAll: () => void;
  onInstall: () => void;
  isDesktop?: boolean;
  onClose: () => void;
}

type SettingsTab = "general" | "editor" | "data" | "extensions" | "about";

const Switch: React.FC<{checked: boolean; onChange: () => void; label: string}> = ({checked, onChange, label}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    className={`switch ${checked ? "on" : ""}`}
    onClick={onChange}
  >
    <span />
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  docsCount,
  snapshotsCount,
  canInstall,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onClearAll,
  onInstall,
  isDesktop,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>("general");

  const navItems: {key: SettingsTab; label: string; icon: LucideIcon}[] = [
    {key: "general", label: "通用设置", icon: SettingsIcon},
    {key: "editor", label: "编辑器", icon: PenLine},
    {key: "data", label: "数据与备份", icon: Database},
    {key:"extensions",label:settings.language==="en"?"Extensions & updates":"插件与更新",icon:Sparkles},
    {key: "about", label: "关于", icon: Info},
  ];

  return (
    <Modal
      title="设置"
      subtitle="偏好会自动保存到本地，仅对当前设备生效。"
      onClose={onClose}
      width={820}
      className="settings-modal"
      footer={
        <div className="modal-foot-row">
          <span className="modal-foot-note">
            <ShieldCheck size={14} /> 所有设置与文章均保存在本机
          </span>
          <button type="button" className="primary-btn" onClick={onClose}>
            完成
          </button>
        </div>
      }
    >
      <div className="settings-layout">
        <nav className="settings-nav" aria-label="设置分类">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`settings-nav-item ${tab === item.key ? "active" : ""}`}
              onClick={() => setTab(item.key)}
            >
              <item.icon size={16} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="settings-content">
          {tab === "general" && (
            <>
              <div className="settings-section">
                <div className="settings-section-title">界面语言</div>
                <div className="option-cards two">
                  <button
                    type="button"
                    className={`option-card ${settings.language === "zh" ? "active" : ""}`}
                    onClick={() => onUpdateSettings({language: "zh"})}
                  >
                    <span className="lang-mark">ZH</span>
                    <div>
                      <div className="option-card-title">简体中文</div>
                      <div className="option-card-desc">中文界面，显示名称「浩Nice」</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    className={`option-card ${settings.language === "en" ? "active" : ""}`}
                    onClick={() => onUpdateSettings({language: "en"})}
                  >
                    <span className="lang-mark">EN</span>
                    <div>
                      <div className="option-card-title">English</div>
                      <div className="option-card-desc">English UI, shown as “HaoNice”</div>
                    </div>
                  </button>
                </div>
                <div className="settings-hint">选择界面语言后应用会自动重新载入。文章内容不会被翻译。</div>
              </div>

              <div className="settings-section">
                <div className="settings-section-title">外观</div>
                <div className="appearance-grid">
                  <button
                    type="button"
                    className={`appearance-card light ${settings.appearance === "light" ? "active" : ""}`}
                    onClick={() => onUpdateSettings({appearance: "light"})}
                  >
                    <div className="appearance-preview light-preview">
                      <div className="ap-side" />
                      <div className="ap-main">
                        <div className="ap-line w60" />
                        <div className="ap-line w90" />
                        <div className="ap-line w75" />
                      </div>
                      <div className="ap-paper" />
                    </div>
                    <div className="appearance-label">
                      <Sun size={15} /> 浅色外观
                      {settings.appearance === "light" && <Check size={15} className="appearance-check" />}
                    </div>
                  </button>
                  <button
                    type="button"
                    className={`appearance-card dark ${settings.appearance === "dark" ? "active" : ""}`}
                    onClick={() => onUpdateSettings({appearance: "dark"})}
                  >
                    <div className="appearance-preview dark-preview">
                      <div className="ap-side" />
                      <div className="ap-main">
                        <div className="ap-line w60" />
                        <div className="ap-line w90" />
                        <div className="ap-line w75" />
                      </div>
                      <div className="ap-paper" />
                    </div>
                    <div className="appearance-label">
                      <Moon size={15} /> 深色外观
                      {settings.appearance === "dark" && <Check size={15} className="appearance-check" />}
                    </div>
                  </button>
                </div>
              </div>

              <div className="settings-section">
                <div className="settings-section-title">预览宽度</div>
                <div className="option-cards two">
                  <button
                    type="button"
                    className={`option-card ${settings.previewWidth === "phone" ? "active" : ""}`}
                    onClick={() => onUpdateSettings({previewWidth: "phone"})}
                  >
                    <Smartphone size={18} />
                    <div>
                      <div className="option-card-title">手机宽度</div>
                      <div className="option-card-desc">约 390px，贴近公众号手机阅读效果</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    className={`option-card ${settings.previewWidth === "wide" ? "active" : ""}`}
                    onClick={() => onUpdateSettings({previewWidth: "wide"})}
                  >
                    <Monitor size={18} />
                    <div>
                      <div className="option-card-title">宽屏宽度</div>
                      <div className="option-card-desc">约 560px，适合查看表格与代码块</div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="settings-section">
                <div className="settings-section-title">公众号与写作</div>
                <div className="settings-rows">
                  <div className="settings-row">
                    <div>
                      <div className="settings-row-title">微信外链转脚注</div>
                      <div className="settings-row-desc">把外部链接自动转成文末的「参考链接」，避免公众号正文中的外链失效</div>
                    </div>
                    <Switch
                      checked={settings.linkToFootnote}
                      onChange={() => onUpdateSettings({linkToFootnote: !settings.linkToFootnote})}
                      label="微信外链转脚注"
                    />
                  </div>
                  <div className="settings-row">
                    <div>
                      <div className="settings-row-title">编辑区与预览同步滚动</div>
                      <div className="settings-row-desc">滚动任意一侧时，另一侧按比例跟随</div>
                    </div>
                    <Switch
                      checked={settings.syncScroll}
                      onChange={() => onUpdateSettings({syncScroll: !settings.syncScroll})}
                      label="同步滚动"
                    />
                  </div>
                  <div className="settings-row">
                    <div>
                      <div className="settings-row-title">自动保存到本地</div>
                      <div className="settings-row-desc">停止输入约半秒后自动写入本机本地数据库</div>
                    </div>
                    <Switch
                      checked={settings.autoSave}
                      onChange={() => onUpdateSettings({autoSave: !settings.autoSave})}
                      label="自动保存"
                    />
                  </div>
                  <div className="settings-row settings-row-stack">
                    <div>
                      <div className="settings-row-title">{settings.language==="en"?"Whale Girl watermark URL (optional)":"鲸娘水印地址（可选）"}</div>
                      <div className="settings-row-desc">{settings.language==="en"?"Defaults to the hosted watermark. If WeChat removes it, use a WeChat image URL or File → Copy image with background.":"默认使用公开的鲸娘水印。若公众号过滤外链，可填写微信素材图片地址，或选择「文件 → 复制带背景长图」。"}</div>
                    </div>
                    <input className="text-input settings-url-input whale-url" type="url"
                      value={settings.whaleBgUrl || ""} placeholder="https://mmbiz.qpic.cn/…"
                      onChange={e=>onUpdateSettings({whaleBgUrl:e.target.value})}/>
                  </div>
                  <div className="settings-row settings-row-stack">
                    <div>
                      <div className="settings-row-title">{settings.language==="en"?"Dragon Shiryu background URL (optional)":"紫龙背景图地址（可选）"}</div>
                      <div className="settings-row-desc">{settings.language==="en"?"For WeChat rich text, enter an HTTPS image URL or leave blank for a jade pattern. File → Copy image with background preserves the portrait.":"复制到公众号时可使用微信素材的 HTTPS 图片地址，留空则显示浅玉色点阵。要保留原图，请选「文件 → 复制带背景长图」。"}</div>
                    </div>
                    <input className="text-input settings-url-input shiryu-url" type="url"
                      value={settings.shiryuBgUrl || ""} placeholder="https://mmbiz.qpic.cn/…"
                      onChange={e=>onUpdateSettings({shiryuBgUrl:e.target.value})}/>
                  </div>
                  <div className="settings-row settings-row-stack">
                    <div>
                      <div className="settings-row-title">{settings.language==="en"?"Judy Hopps background URL (optional)":"朱迪警官背景图地址（可选）"}</div>
                      <div className="settings-row-desc">{settings.language==="en"?"For WeChat rich text, enter an HTTPS image URL or leave blank for a star pattern. File → Copy image with background preserves the portrait.":"复制到公众号时可使用微信素材的 HTTPS 图片地址，留空则显示星点背景。要保留原图，请选「文件 → 复制带背景长图」。"}</div>
                    </div>
                    <input className="text-input settings-url-input judy-url" type="url"
                      value={settings.judyBgUrl || ""} placeholder="https://mmbiz.qpic.cn/…"
                      onChange={e=>onUpdateSettings({judyBgUrl:e.target.value})}/>
                  </div>
                  <div className="settings-row settings-row-stack">
                    <div>
                      <div className="settings-row-title">{settings.language==="en"?"Seiya background URL (optional)":"星矢背景图地址（可选）"}</div>
                      <div className="settings-row-desc">{settings.language==="en"?"For WeChat rich text, enter an HTTPS image URL or leave blank for a star pattern. File → Copy image with background preserves the portrait.":"复制到公众号时可使用微信素材的 HTTPS 图片地址，留空则显示星点背景。要保留原图，请选「文件 → 复制带背景长图」。"}</div>
                    </div>
                    <input className="text-input settings-url-input seiya-url" type="url"
                      value={settings.seiyaBgUrl || ""} placeholder="https://mmbiz.qpic.cn/…"
                      onChange={e=>onUpdateSettings({seiyaBgUrl:e.target.value})}/>
                  </div>
                  <div className="settings-row settings-row-stack">
                    <div>
                      <div className="settings-row-title">皮卡丘背景图公网地址（可选）</div>
                      <div className="settings-row-desc">
                        复制到公众号时可填写微信素材的 HTTPS 图片地址，留空则显示浅黄渐变。要保留皮卡丘人物，请选「文件 → 复制带背景长图」。
                      </div>
                    </div>
                    <input
                      className="text-input settings-url-input"
                      type="url"
                      value={settings.pikachuBgUrl || ""}
                      onChange={(e) => onUpdateSettings({pikachuBgUrl: e.target.value})}
                      placeholder="https://mmbiz.qpic.cn/…"
                      aria-label="皮卡丘背景图公网地址"
                      spellCheck={false}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === "editor" && (
            <>
              <div className="settings-section">
                <div className="settings-section-title">编辑器字号</div>
                <div className="segmented-options">
                  {[13, 14, 15, 16].map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={`segmented-option ${settings.editorFontSize === size ? "active" : ""}`}
                      onClick={() => onUpdateSettings({editorFontSize: size})}
                    >
                      {size}px
                    </button>
                  ))}
                </div>
                <div className="settings-hint">仅影响左侧 Markdown 编辑区，不影响公众号正文字号。</div>
              </div>

              <div className="settings-section">
                <div className="settings-section-title">编辑体验</div>
                <div className="settings-rows">
                  <div className="settings-row">
                    <div>
                      <div className="settings-row-title">显示行号</div>
                      <div className="settings-row-desc">在编辑区左侧显示行号，便于定位长文</div>
                    </div>
                    <Switch
                      checked={settings.showLineNumbers}
                      onChange={() => onUpdateSettings({showLineNumbers: !settings.showLineNumbers})}
                      label="显示行号"
                    />
                  </div>
                  <div className="settings-row">
                    <div>
                      <div className="settings-row-title">Mac 风格代码栏</div>
                      <div className="settings-row-desc">代码块顶部显示红黄绿圆点与语言标签</div>
                    </div>
                    <Switch
                      checked={settings.macCode}
                      onChange={() => onUpdateSettings({macCode: !settings.macCode})}
                      label="Mac 风格代码栏"
                    />
                  </div>
                </div>
              </div>

              <div className="settings-tip-card">
                <Keyboard size={18} />
                <div>
                  <div className="settings-tip-title">常用快捷键</div>
                  <div className="settings-tip-text">
                    <kbd>Ctrl</kbd> + <kbd>B</kbd> 粗体 · <kbd>Ctrl</kbd> + <kbd>I</kbd> 斜体 · <kbd>Ctrl</kbd> +{" "}
                    <kbd>K</kbd> 链接 · <kbd>Ctrl</kbd> + <kbd>F</kbd> 查找替换 · <kbd>Ctrl</kbd> + <kbd>S</kbd>{" "}
                    保存历史版本
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === "data" && (
            <>
              <div className="settings-section">
                <div className="settings-section-title">本地数据概览</div>
                <div className="stat-cards">
                  <div className="stat-card">
                    <FileText size={18} />
                    <div className="stat-num">{docsCount}</div>
                    <div className="stat-label">篇文章</div>
                  </div>
                  <div className="stat-card">
                    <History size={18} />
                    <div className="stat-num">{snapshotsCount}</div>
                    <div className="stat-label">个历史版本</div>
                  </div>
                  <div className="stat-card">
                    <Palette size={18} />
                    <div className="stat-num">{THEMES.length}</div>
                    <div className="stat-label">套内置主题</div>
                  </div>
                </div>
              </div>

              <div className="settings-section">
                <div className="settings-section-title">备份与迁移</div>
                <div className="option-cards two">
                  <button type="button" className="option-card" onClick={onExportBackup}>
                    <Archive size={18} />
                    <div>
                      <div className="option-card-title">导出全部备份</div>
                      <div className="option-card-desc">把全部文章、历史版本和设置导出为 JSON 文件</div>
                    </div>
                  </button>
                  <button type="button" className="option-card" onClick={onImportBackup}>
                    <FolderDown size={18} />
                    <div>
                      <div className="option-card-title">导入备份</div>
                      <div className="option-card-desc">从之前导出的 JSON 备份恢复，合并同 ID 文章</div>
                    </div>
                  </button>
                </div>
                <div className="settings-hint">
                  <HardDrive size={13} /> 数据保存在本机应用的 IndexedDB 中。更换设备、卸载应用或清除应用数据前，请先导出备份。
                </div>
              </div>

              <div className="settings-section danger-zone">
                <div className="settings-section-title">危险操作</div>
                <div className="danger-row">
                  <div>
                    <div className="settings-row-title">清空全部本地数据</div>
                    <div className="settings-row-desc">删除所有文章、历史版本与设置，并恢复到初始示例状态</div>
                  </div>
                  <button type="button" className="danger-btn" onClick={onClearAll}>
                    <Trash2 size={14} /> 清空数据
                  </button>
                </div>
              </div>
            </>
          )}

          {tab==="extensions" && <ExtensionCenter settings={settings} update={onUpdateSettings}/>}
          {tab === "about" && (
            <div className="about-panel">
              <div className="about-brand">
                <BrandMark size={52} />
                <div>
                  <div className="about-name">浩Nice 本地版</div>
                  <div className="about-version">Version 2.1.0 · 离线可用的公众号排版工作台</div>
                </div>
              </div>
              <p className="about-desc">
                参照 mdnice 的编辑体验重新实现的本地优先版本：保留 Markdown 写作、主题切换、一键复制到公众号等核心能力，
                去掉登录与云端依赖，所有文章只保存在你的电脑里。
              </p>
              <div className="about-features">
                <span><CloudOff size={14} /> 无需登录</span>
                <span><ShieldCheck size={14} /> 本地存储</span>
                <span><Palette size={14} /> {THEMES.length} 套主题</span>
                <span><Sparkles size={14} /> 内联样式复制</span>
                <span><Database size={14} /> 历史版本</span>
                <span><Download size={14} /> 多种导出</span>
              </div>
              <div className="about-actions">
                {isDesktop ? (
                  <div className="desktop-badge">
                    <Check size={15} /> 当前正以桌面版运行
                  </div>
                ) : (
                  <button type="button" className="primary-btn" onClick={onInstall}>
                    <Download size={15} /> {canInstall ? "安装到桌面" : "如何安装到桌面"}
                  </button>
                )}
              </div>
              <div className="about-credit">
                主题名称与封面参考自 mdnice 社区公开主题，版权归原作者所有。本软件仅用于本地个人写作与排版。
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
