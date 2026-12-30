export type ViewMode = "split" | "editor" | "preview";
export type PreviewWidth = "phone" | "wide";
export type AppAppearance = "light" | "dark";
export type AppLanguage = "zh" | "en";
export type CodeThemeId = "atom-dark" | "github-light" | "monokai" | "xcode" | "vs2015" | "dracula";

export interface Doc {
  folder?: string;
  id: string;
  title: string;
  titleManual?: boolean;
  content: string;
  themeId: string;
  customCss?: string;
  favorite?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Snapshot {
  id: string;
  docId: string;
  title: string;
  content: string;
  themeId: string;
  customCss?: string;
  label: string;
  createdAt: number;
}

export interface Settings {
  backgrounds?: Record<string, import("./background").Background>;
  articleTopics?: string[];
  plugins?: import("./plugins").WritingPlugin[];
  disabledPlugins?: string[];
  designPresets?: {name:string; design:import("./design").Design}[];
  codeTheme: CodeThemeId;
  macCode: boolean;
  linkToFootnote: boolean;
  syncScroll: boolean;
  showImgName: boolean;
  showLineNumbers: boolean;
  autoSave: boolean;
  previewWidth: PreviewWidth;
  fontSize: number;
  lineHeight: number;
  editorFontSize: number;
  appearance: AppAppearance;
  language: AppLanguage;
  viewMode: ViewMode;
  sidebarOpen: boolean;
  favoriteThemes: string[];
  pikachuBgUrl?: string;
  whaleBgUrl?: string;
  seiyaBgUrl?: string;
  judyBgUrl?: string;
  shiryuBgUrl?: string;
  reviewCopy?: boolean;
  mathImages?: boolean;
}

export interface BackupPayload {
  app: "marknice-local";
  version: 1;
  exportedAt: string;
  docs: Doc[];
  snapshots: Snapshot[];
  settings: Settings;
}
