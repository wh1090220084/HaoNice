import React from "react";
import {
  CircleHelp,
  Copy,
  FileCode2,
  History,
  Maximize2,
  Moon,
  Palette,
  Save,
  Sun,
} from "lucide-react";
import type {AppActions} from "../lib/actions";
import type {Settings} from "../lib/types";

interface RightRailProps {
  settings: Settings;
  copying: boolean;
  actions: AppActions;
}

export const RightRail: React.FC<RightRailProps> = ({settings, copying, actions}) => {
  return (
    <aside className="right-rail" aria-label="快捷操作">
      <div className="rail-group">
        <button
          type="button"
          className="rail-btn rail-accent"
          data-tip="主题库"
          onClick={actions.openTheme}
          aria-label="打开主题库"
        >
          <Palette size={18} />
        </button>
        <button
          type="button"
          className="rail-btn"
          data-tip="复制到公众号"
          onClick={actions.copyWechat}
          disabled={copying}
          aria-label="复制到公众号"
        >
          <Copy size={18} />
        </button>
        <button
          type="button"
          className="rail-btn"
          data-tip="导出 HTML"
          onClick={actions.exportHtml}
          aria-label="导出 HTML"
        >
          <FileCode2 size={18} />
        </button>
        <span className="rail-divider" />
        <button
          type="button"
          className="rail-btn"
          data-tip="保存历史版本"
          onClick={actions.saveSnapshot}
          aria-label="保存历史版本"
        >
          <Save size={18} />
        </button>
        <button
          type="button"
          className="rail-btn"
          data-tip="历史版本"
          onClick={actions.openHistory}
          aria-label="历史版本"
        >
          <History size={18} />
        </button>
        <button
          type="button"
          className="rail-btn"
          data-tip="全屏预览"
          onClick={actions.toggleFullPreview}
          aria-label="全屏预览"
        >
          <Maximize2 size={18} />
        </button>
      </div>
      <div className="rail-group rail-bottom">
        <button
          type="button"
          className="rail-btn"
          data-tip={settings.appearance === "dark" ? "切换浅色外观" : "切换深色外观"}
          onClick={() =>
            actions.updateSettings({appearance: settings.appearance === "dark" ? "light" : "dark"})
          }
          aria-label="切换外观"
        >
          {settings.appearance === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button
          type="button"
          className="rail-btn"
          data-tip="使用指南与快捷键"
          onClick={() => actions.openHelp("shortcuts")}
          aria-label="帮助"
        >
          <CircleHelp size={18} />
        </button>
        <div className="rail-badge" title="本地运行 · 数据不出本机">
          <span>LOCAL</span>
        </div>
      </div>
    </aside>
  );
};
