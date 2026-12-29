/// <reference types="vite/client" />
declare module "*.md?raw" {
  const content: string;
  export default content;
}
declare module "markdown-it-footnote";
declare module "markdown-it-task-lists";
declare module "@vscode/markdown-it-katex";

interface DesktopUpdate {
  version:string;
  supported:boolean;
  auto:boolean;
  last:number;
  status:"idle"|"checking"|"available"|"downloading"|"current"|"ready"|"invalid"|"failed";
  latest:string;
  progress:number;
}
interface MarkniceDesktopApi {
  service:(action:"loaded"|"state"|"check"|"install"|"enable"|"disable")=>Promise<DesktopUpdate>;
  subscribeUpdates:(fn:(value:DesktopUpdate)=>void)=>()=>void;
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
