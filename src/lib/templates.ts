import paperMd from "../content/tpl-paper.md?raw";
import welcomeMd from "../content/welcome.md?raw";
import syntaxMd from "../content/syntax.md?raw";
import techMd from "../content/tpl-tech.md?raw";
import weeklyMd from "../content/tpl-weekly.md?raw";
import readingMd from "../content/tpl-reading.md?raw";
import announceMd from "../content/tpl-announce.md?raw";
import essayMd from "../content/tpl-essay.md?raw";
import type {Doc, Settings} from "./types";
import {uid} from "./utils";

export interface TemplateItem {
  id: string;
  name: string;
  description: string;
  tag: string;
  accent: string;
  content: string;
}

export const TEMPLATES: TemplateItem[] = [
  {
    id: "paper", name: "论文解读", tag: "科研", accent: "#0d9488",
    description: "研究动机、方法、实验与局限", content: paperMd,
  },
  {
    id: "tech",
    name: "技术博客",
    description: "问题背景、方案设计、代码示例与总结",
    tag: "技术",
    accent: "#3b82f6",
    content: techMd,
  },
  {
    id: "weekly",
    name: "产品周报",
    description: "本周进展、关键数据、下周计划与风险",
    tag: "职场",
    accent: "#8b5cf6",
    content: weeklyMd,
  },
  {
    id: "reading",
    name: "读书笔记",
    description: "核心观点、行动清单与金句摘录",
    tag: "阅读",
    accent: "#f59e0b",
    content: readingMd,
  },
  {
    id: "announce",
    name: "活动公告",
    description: "时间地点、活动亮点、流程与报名方式",
    tag: "运营",
    accent: "#10b981",
    content: announceMd,
  },
  {
    id: "essay",
    name: "观点长文",
    description: "引子、分论点与收束，适合深度表达",
    tag: "随笔",
    accent: "#ef6f60",
    content: essayMd,
  },
];

export const WELCOME_CONTENT = welcomeMd;
export const SYNTAX_CONTENT = syntaxMd;

export const DEFAULT_SETTINGS: Settings = {
  codeTheme: "atom-dark",
  macCode: true,
  linkToFootnote: false,
  syncScroll: true,
  showImgName: false,
  showLineNumbers: true,
  autoSave: true,
  previewWidth: "phone",
  fontSize: 16,
  lineHeight: 1.8,
  editorFontSize: 14,
  appearance: "light",
  language: "zh",
  viewMode: "split",
  sidebarOpen: true,
  favoriteThemes: ["orange", "obsidian", "green"],
  pikachuBgUrl: "",
};

export const createSeedDocs = (): Doc[] => {
  const now = Date.now();
  return [
    {
      id: uid(),
      title: "欢迎使用 浩Nice",
      titleManual: true,
      content: welcomeMd,
      themeId: "orange",
      customCss: "",
      favorite: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uid(),
      title: "Markdown 语法速查",
      titleManual: true,
      content: syntaxMd,
      themeId: "green",
      customCss: "",
      favorite: false,
      createdAt: now - 1000 * 60 * 60 * 24,
      updatedAt: now - 1000 * 60 * 60 * 24,
    },
  ];
};

export const createBlankDoc = (themeId = "orange"): Doc => {
  const now = Date.now();
  return {
    id: uid(),
    title: "未命名文章",
    titleManual: false,
    content: "",
    themeId,
    customCss: "",
    favorite: false,
    createdAt: now,
    updatedAt: now,
  };
};

export const createDocFromTemplate = (template: TemplateItem, themeId = "orange"): Doc => {
  const now = Date.now();
  const heading = template.content.match(/^\s*#\s+(.+)$/m);
  return {
    id: uid(),
    title: heading ? heading[1].trim() : template.name,
    titleManual: true,
    content: template.content,
    themeId,
    customCss: "",
    favorite: false,
    createdAt: now,
    updatedAt: now,
  };
};
