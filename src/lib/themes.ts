import pikachuCover from "../styles/pikachu.svg?inline";
import type {CodeThemeId} from "./types";

export type ThemeMood = "light" | "dark" | "minimal" | "creative";

export interface Theme {
  id: string;
  name: string;
  author: string;
  description: string;
  cover: string;
  mood: ThemeMood;
  accent: string;
  isNew?: boolean;
  defaultCodeTheme?: CodeThemeId;
}

/**
 * 主题顺序：5 套本地定制主题（紫龙、朱迪警官、鲸娘、星矢、皮卡丘）+ 参考站点主题，每页 12 套，共 35 套。
 * 封面图随应用打包，离线可用。
 */
export const THEMES: Theme[] = [
  {
    id: "dragon-shiryu",
    name: "紫龙",
    author: "浩Nice 定制",
    description: "圣斗士星矢 · 天龙座紫龙、翡翠圣衣与腾空青龙",
    cover: "./themes/shiryu.png",
    mood: "creative",
    accent: "#087363",
    isNew: true,
    defaultCodeTheme: "github-light",
  },
  {
    id: "judy-hopps",
    name: "朱迪警官",
    author: "浩Nice 定制",
    description: "疯狂动物城 · 朱迪警官、金色警徽与浅蓝人物水印",
    cover: "./themes/judy.png",
    mood: "creative",
    accent: "#2365a4",
    isNew: true,
    defaultCodeTheme: "github-light",
  },
  {
    id: "whale-girl",
    name: "鲸娘",
    author: "浩Nice 定制",
    description: "深海蓝白与鲸尾点缀，女仆围裙的清爽与冬日毛衣的温柔",
    cover: "./themes/whale-girl.png",
    mood: "creative",
    accent: "#3f6fc9",
    isNew: true,
    defaultCodeTheme: "github-light",
  },
  {
    id: "saint-seiya",
    name: "星矢",
    author: "浩Nice 定制",
    description: "星矢 · 天马圣衣、蓝紫星空与鎏金标题",
    cover: "./themes/seiya.webp",
    mood: "dark",
    accent: "#f2c14e",
    isNew: true,
    defaultCodeTheme: "dracula",
  },
  {
    id: "pikachu",
    name: "皮卡丘",
    author: "浩Nice 定制",
    description: "皮卡丘 · 挥手的皮卡丘、闪电尾巴与奶油色漫画排版",
    cover: pikachuCover,
    mood: "creative",
    accent: "#f5c400",
    isNew: true,
  },
  {
    id: "double-shadow",
    name: "重影",
    author: "优秀的大鹏",
    description: "看标题就有视觉模糊，谍影重重的感觉",
    cover: "./themes/3060.png",
    mood: "creative",
    accent: "#ff4f79",
    isNew: true,
  },
  {
    id: "cupid",
    name: "丘比特忙",
    author: "优秀的大鹏",
    description: "蓝紫描边卡片，温柔浪漫",
    cover: "./themes/3050.png",
    mood: "creative",
    accent: "#827fc4",
    isNew: true,
  },
  {
    id: "singularity",
    name: "奇点",
    author: "倪豪",
    description: "奇点读书会风格，靛蓝配暖黄",
    cover: "./themes/1377.png",
    mood: "creative",
    accent: "#3e4ca3",
    isNew: true,
  },
  {
    id: "lakeside",
    name: "雁栖湖",
    author: "优秀的大鹏",
    description: "国科大雁栖湖记忆，清爽蓝白",
    cover: "./themes/1348.png",
    mood: "light",
    accent: "#2584b5",
    isNew: true,
  },
  {
    id: "lemon",
    name: "柠檬黄",
    author: "PM维他命",
    description: "暖黄点缀，明快清爽",
    cover: "./themes/11773.png",
    mood: "light",
    accent: "#f5b82e",
    isNew: true,
  },
  {
    id: "orange",
    name: "橙心",
    author: "优秀的大鹏",
    description: "珊瑚橙点缀，经典公众号排版",
    cover: "./themes/1.png",
    mood: "light",
    accent: "#ef6f60",
  },
  {
    id: "purple",
    name: "姹紫",
    author: "一淼",
    description: "优雅紫调，清晰有力",
    cover: "./themes/3.png",
    mood: "light",
    accent: "#7c4dff",
  },
  {
    id: "tender-green",
    name: "嫩青",
    author: "优秀的大鹏",
    description: "低饱和青绿，清爽耐看",
    cover: "./themes/4.png",
    mood: "light",
    accent: "#2bb3a3",
  },
  {
    id: "green",
    name: "绿意",
    author: "夜尽天明",
    description: "清新草木绿，读起来很舒服",
    cover: "./themes/5.png",
    mood: "light",
    accent: "#35b378",
  },
  {
    id: "red",
    name: "红绯",
    author: "HeyRain",
    description: "热烈红绯，重点突出",
    cover: "./themes/6.png",
    mood: "light",
    accent: "#e8483f",
  },
  {
    id: "blue",
    name: "蓝莹",
    author: "谭淞宸",
    description: "清透蓝色，适合技术与产品内容",
    cover: "./themes/8.png",
    mood: "light",
    accent: "#3b82f6",
  },
  {
    id: "orchid",
    name: "兰青",
    author: "krahets",
    description: "青蓝配色，LeetCode 作者同款风格",
    cover: "./themes/10.png",
    mood: "light",
    accent: "#009688",
  },
  {
    id: "yamabuki",
    name: "山吹",
    author: "优秀的大鹏",
    description: "暖金与米白，温柔明亮",
    cover: "./themes/11.png",
    mood: "light",
    accent: "#e9a23b",
  },
  {
    id: "top-dev",
    name: "前端之巅同款",
    author: "HeyRain",
    description: "前端之巅同款，红橙标题",
    cover: "./themes/12.png",
    mood: "light",
    accent: "#ef6f60",
  },
  {
    id: "geek-black",
    name: "极客黑",
    author: "野生萌萌怪",
    description: "黑橙撞色，代码感十足",
    cover: "./themes/13.png",
    mood: "creative",
    accent: "#ef7060",
  },
  {
    id: "rose-purple",
    name: "蔷薇紫",
    author: "HeyRain",
    description: "柔雾紫，浪漫且专业",
    cover: "./themes/15.png",
    mood: "light",
    accent: "#8b5cf6",
  },
  {
    id: "sprout",
    name: "萌绿",
    author: "Koala",
    description: "嫩芽绿，轻盈活泼",
    cover: "./themes/16.png",
    mood: "light",
    accent: "#28ca71",
  },
  {
    id: "fullstack-blue",
    name: "全栈蓝",
    author: "Nealyang",
    description: "全栈技术风，蓝色标题与卡片",
    cover: "./themes/17.png",
    mood: "light",
    accent: "#3594f7",
  },
  {
    id: "minimal-black",
    name: "极简黑",
    author: "小鱼",
    description: "黑白克制，留白充足",
    cover: "./themes/18.png",
    mood: "minimal",
    accent: "#111111",
  },
  {
    id: "orange-blue",
    name: "橙蓝风",
    author: "Bin",
    description: "橙蓝互补，干净利落",
    cover: "./themes/19.jpg",
    mood: "light",
    accent: "#eb6161",
  },
  {
    id: "amber",
    name: "明黄",
    author: "PM维他命",
    description: "黑黄撞色，醒目有力",
    cover: "./themes/33.png",
    mood: "creative",
    accent: "#ffc300",
  },
  {
    id: "night-purple",
    name: "凝夜紫",
    author: "童欧巴",
    description: "适配深色模式，在夜色里发光",
    cover: "./themes/35.jpg",
    mood: "dark",
    accent: "#a78bfa",
    defaultCodeTheme: "dracula",
  },
  {
    id: "pink",
    name: "萌粉",
    author: "上官追风",
    description: "可爱粉调，适合生活与种草",
    cover: "./themes/42.png",
    mood: "creative",
    accent: "#f472b6",
  },
  {
    id: "obsidian",
    name: "Obsidian",
    author: "三钻",
    description: "暗色 Hexo 主题，简约而优雅",
    cover: "./themes/44.png",
    mood: "dark",
    accent: "#f4569d",
    defaultCodeTheme: "atom-dark",
  },
  {
    id: "vivid-blue",
    name: "灵动蓝",
    author: "Tusi",
    description: "深蓝渐变，沉浸式阅读",
    cover: "./themes/45.png",
    mood: "dark",
    accent: "#5aa9ff",
    defaultCodeTheme: "dracula",
  },
  {
    id: "grassland",
    name: "草原绿",
    author: "超人",
    description: "绿油油的大草原",
    cover: "./themes/48.jpg",
    mood: "light",
    accent: "#399003",
  },
  {
    id: "tech-blue",
    name: "科技蓝",
    author: "夜尽天明",
    description: "理性蓝调，结构清晰",
    cover: "./themes/51.png",
    mood: "light",
    accent: "#0e8aeb",
  },
  {
    id: "weformat",
    name: "WeFormat",
    author: "优秀的大鹏",
    description: "橙红强调，杂志感排版",
    cover: "./themes/62.png",
    mood: "light",
    accent: "#ff3502",
  },
  {
    id: "simple",
    name: "简",
    author: "野生萌萌怪",
    description: "极简黑白，橙色点睛",
    cover: "./themes/63.png",
    mood: "minimal",
    accent: "#e46918",
  },
  {
    id: "memo",
    name: "便签纸",
    author: "老法师昭昭",
    description: "锤子便签主题第 2 版，手写温度",
    cover: "./themes/1653.png",
    mood: "creative",
    accent: "#c94f3d",
  },
];

export const THEME_MAP: Record<string, Theme> = Object.fromEntries(THEMES.map((t) => [t.id, t]));

export const DEFAULT_THEME_ID = "orange";

export const getTheme = (id: string | undefined | null): Theme =>
  (id && THEME_MAP[id]) || THEME_MAP[DEFAULT_THEME_ID];

export interface CodeTheme {
  id: CodeThemeId;
  name: string;
  background: string;
  foreground: string;
}

export const CODE_THEMES: CodeTheme[] = [
  {id: "atom-dark", name: "Atom One Dark", background: "#282c34", foreground: "#abb2bf"},
  {id: "github-light", name: "GitHub Light", background: "#f6f8fa", foreground: "#24292f"},
  {id: "monokai", name: "Monokai", background: "#272822", foreground: "#f8f8f2"},
  {id: "xcode", name: "Xcode", background: "#ffffff", foreground: "#1f1f24"},
  {id: "vs2015", name: "VS 2015", background: "#1e1e1e", foreground: "#d4d4d4"},
  {id: "dracula", name: "Dracula", background: "#282a36", foreground: "#f8f8f2"},
];
