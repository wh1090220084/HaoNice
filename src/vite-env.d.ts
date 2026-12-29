/// <reference types="vite/client" />
declare module "*.md?raw" {
  const content: string;
  export default content;
}
declare module "markdown-it-footnote";
declare module "markdown-it-task-lists";
declare module "@vscode/markdown-it-katex";

interface MarkniceDesktopApi {
  isDesktop: true;
  platform: string;
  exportPdf: (payload: {html: string; suggestedName: string}) => Promise<{
    ok: boolean;
    canceled?: boolean;
    filePath?: string;
    error?: string;
  }>;
  openExternal: (url: string) => Promise<boolean>;
}

interface Window {
  markniceDesktop?: MarkniceDesktopApi;
}
