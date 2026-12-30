import type {FormatCommand} from "./editor";
import type {TemplateItem} from "./templates";
import type {PreviewWidth, Settings, ViewMode} from "./types";

export type HelpTab = "guide" | "shortcuts" | "about";

export interface AppActions {
  newDoc: () => void;
  duplicateDoc: (id: string) => void;
  requestRename: (id: string) => void;
  requestDelete: (id: string) => void;
  toggleFavoriteDoc: (id: string) => void;
  selectDoc: (id: string) => void;
  applyTemplate: (template: TemplateItem) => void;
  importMarkdown: () => void;
  exportMarkdown: () => void;
  exportHtml: () => void;
  exportPdf: () => void;
  exportPng: () => void;
  copyPng: () => void;
  exportBackup: () => void;
  importBackup: () => void;
  runFormat: (cmd: FormatCommand) => void;
  pickImage: () => void;
  openTheme: () => void;
  openBackground: () => void;
  openStyle: () => void;
  openSettings: () => void;
  openHistory: () => void;
  openHelp: (tab?: HelpTab) => void;
  openFind: () => void;
  toggleLinkToFootnote: () => void;
  toggleSyncScroll: () => void;
  toggleFocus: () => void;
  toggleFullPreview: () => void;
  setViewMode: (mode: ViewMode) => void;
  setPreviewWidth: (width: PreviewWidth) => void;
  toggleSidebar: () => void;
  saveSnapshot: () => void;
  copyWechat: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetThemeStyle: () => void;
  installApp: () => void;
  canInstall: boolean;
  isDesktop: boolean;
}
