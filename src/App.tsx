import {BackgroundModal} from "./components/BackgroundModal";
import {backgroundStyle} from "./lib/background";
import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import type {EditorView} from "@codemirror/view";
import {Loader2, Minimize2, PenLine, Eye} from "lucide-react";
import {TopBar} from "./components/TopBar";
import {DocumentTabs} from "./components/DocumentTabs";
import {Sidebar} from "./components/Sidebar";
import {EditorPane, insertImageFile} from "./components/EditorPane";
import {PreviewPane} from "./components/PreviewPane";
import {ThemeModal} from "./components/ThemeModal";
import {CopyReview} from "./components/CopyReview";
import type {InlineExportResult} from "./lib/exporter";
import {StyleModal} from "./components/StyleModal";
import {SettingsModal} from "./components/SettingsModal";
import {HistoryModal} from "./components/HistoryModal";
import {HelpModal} from "./components/HelpModal";
import {RenameModal} from "./components/RenameModal";
import {ConfirmModal} from "./components/ConfirmModal";
import {FullPreview} from "./components/FullPreview";
import {Toast, type ToastData, type ToastTone} from "./components/Toast";
import {BrandMark} from "./components/Brand";
import type {AppActions, HelpTab} from "./lib/actions";
import type {BackupPayload, Doc, Settings, Snapshot} from "./lib/types";
import {runFormatCommand, type FormatCommand} from "./lib/editor";
import {DEFAULT_SETTINGS, SYNTAX_CONTENT, TEMPLATES, WELCOME_CONTENT, createBlankDoc, createDocFromTemplate, createSeedDocs, type TemplateItem} from "./lib/templates";
import {DEFAULT_THEME_ID, getTheme} from "./lib/themes";
import {
  clearAllData,
  deleteDocFromDB,
  deleteSnapshotFromDB,
  getKV,
  loadAllSnapshots,
  loadDocs,
  putDoc,
  putSnapshot,
  replaceAllData,
  setKV,
} from "./lib/storage";
import {renderMarkdown} from "./lib/markdown";
import {
  buildInlineExport,
  buildStandaloneHtml,
  copyRichHtml,
  exportElementAsPng,
  exportHtmlFile,
  exportMarkdownFile,
  printHtml,
} from "./lib/exporter";
import {useDebouncedValue, useMediaQuery} from "./lib/hooks";
import {appName, startUiTranslation} from "./lib/i18n";
import {
  clamp,
  countWords,
  downloadText,
  formatFullDate,
  safeFileName,
  titleFromContent,
  uid,
} from "./lib/utils";

type ModalState =
  | {type: "theme"}
  | {type: "background"}
  | {type: "style"}
  | {type: "settings"}
  | {type: "history"}
  | {type: "help"; tab: HelpTab}
  | {type: "rename"; docId: string}
  | {type: "delete"; docId: string}
  | {type: "clearData"}
  | {type: "fullPreview"}
  | null;

type SaveStatus = "saved" | "saving" | "unsaved" | "error";

const IS_DESKTOP = typeof window !== "undefined" && !!window.markniceDesktop?.isDesktop;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: "accepted" | "dismissed"}>;
}

const docSignature = (doc: Doc): string =>
  JSON.stringify([doc.title, doc.titleManual, doc.content, doc.themeId, doc.customCss || "", doc.folder || "", !!doc.favorite]);

const normalizeDoc = (raw: unknown): Doc | null => {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<Doc>;
  if (typeof r.id !== "string" || typeof r.content !== "string") return null;
  const now = Date.now();
  return {
    id: r.id,
    title: typeof r.title === "string" ? r.title : titleFromContent(r.content),
    titleManual: r.titleManual !== false,
    content: r.content,
    themeId: typeof r.themeId === "string" ? r.themeId : DEFAULT_THEME_ID,
    customCss: typeof r.customCss === "string" ? r.customCss : "",
    folder: typeof r.folder === "string" ? r.folder.trim().slice(0,48) : "",
    favorite: !!r.favorite,
    createdAt: typeof r.createdAt === "number" ? r.createdAt : now,
    updatedAt: typeof r.updatedAt === "number" ? r.updatedAt : now,
  };
};

export default function App() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const loadedLibrary = useRef(false);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [activeId, setActiveId] = useState("");
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [modal, setModal] = useState<ModalState>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const isNarrow = useMediaQuery("(max-width: 960px)");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [review, setReview] = useState<InlineExportResult | null>(null);
  const [copying, setCopying] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [editorRatio, setEditorRatio] = useState(0.5);
  const [mobilePane, setMobilePane] = useState<"editor" | "preview">("editor");
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const docsRef = useRef<Doc[]>([]);
  const activeIdRef = useRef("");
  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS);
  const snapshotsRef = useRef<Snapshot[]>([]);
  const editorRef = useRef<EditorView | null>(null);
  const saveTimersRef = useRef<Map<string, number>>(new Map());
  const savedSignaturesRef = useRef<Map<string, string>>(new Map());
  const toastIdRef = useRef(0);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const markdownInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const loadingRef = useRef(true);
  loadingRef.current = loading;

  const notify = useCallback((message: string, tone: ToastTone = "success") => {
    toastIdRef.current += 1;
    setToast({id: toastIdRef.current, message, tone});
  }, []);
  const closeToast = useCallback(() => setToast(null), []);

  const applyDocs = useCallback((next: Doc[]) => {
    docsRef.current = next;
    setDocs(next);
  }, []);

  const applySnapshots = useCallback((next: Snapshot[]) => {
    snapshotsRef.current = next;
    setSnapshots(next);
  }, []);

  const applyActiveId = useCallback((id: string) => {
    activeIdRef.current = id;
    setActiveId(id);
    void setKV("activeDocId", id).catch(() => {});
  }, []);

  /* ---------------- 初始化 ---------------- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [storedSettings, storedDocs, storedActive, allSnaps, storedTabs] = await Promise.all([
          getKV<Partial<Settings>>("settings", {}),
          loadDocs(),
          getKV<string>("activeDocId", ""),
          loadAllSnapshots(),
          getKV<string[]>("openDocIds", []),
        ]);
        if (cancelled) return;
        const mergedSettings: Settings = {
          ...DEFAULT_SETTINGS,
          ...storedSettings,
          favoriteThemes: Array.isArray(storedSettings.favoriteThemes)
            ? storedSettings.favoriteThemes
            : [...DEFAULT_SETTINGS.favoriteThemes],
        };
        settingsRef.current = mergedSettings;
        setSettings(mergedSettings);

        let list = storedDocs;
        if (list.length === 0) {
          list = createSeedDocs();
          for (const d of list) await putDoc(d);
        }
        for (const d of list) savedSignaturesRef.current.set(d.id, docSignature(d));
        docsRef.current = list;
        setDocs(list);
        const active = list.find((d) => d.id === storedActive) || list[0];
        activeIdRef.current = active.id;
        setActiveId(active.id);
        setOpenIds(Array.from(new Set([...(Array.isArray(storedTabs)?storedTabs:[]),active.id]))
          .filter(id=>list.some(d=>d.id===id)));
        if (storedActive !== active.id) void setKV("activeDocId", active.id).catch(() => {});
        snapshotsRef.current = allSnaps;
        setSnapshots(allSnaps);
        loadedLibrary.current = true;
        setSaveStatus("saved");
      } catch (err) {
        console.error("[浩Nice] 初始化本地数据失败", err);
        const seeds = createSeedDocs();
        docsRef.current = seeds;
        setDocs(seeds);
        activeIdRef.current = seeds[0].id;
        setActiveId(seeds[0].id);
        setSaveStatus("saved");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(()=>{
    const api=window.markniceDesktop;
    if(loading || !loadedLibrary.current || !api?.service) return;
    const stop=api.subscribeUpdates(state=>{
      if(state.status==="available") notify(settingsRef.current.language==="en"
        ? "HaoNice "+state.latest+" available in Settings → Extensions & updates"
        : "发现新版本 "+state.latest+"，可在设置 → 插件与更新中下载","info");
    });
    void api.service("loaded").catch(()=>{});
    return stop;
  },[loading,notify]);

  /* ---------------- 设置持久化 ---------------- */
  useEffect(() => {
    if (loading) return;
    const timer = window.setTimeout(() => {
      void setKV("settings", settings).catch(() => {});
    }, 300);
    return () => window.clearTimeout(timer);
  }, [settings, loading]);

  useEffect(() => {
    document.documentElement.dataset.appearance = settings.appearance;
    document.documentElement.style.colorScheme = settings.appearance;
  }, [settings.appearance]);

  // 界面语言：中文为源语言；英文通过语言包 + UI 翻译层实时生效
  useEffect(() => {
    return startUiTranslation(settings.language);
  }, [settings.language]);

  const activeDoc = useMemo(
    () => docs.find((d) => d.id === activeId) || docs[0] || null,
    [docs, activeId]
  );
  const activeTheme = getTheme(activeDoc?.themeId);

  useEffect(() => {
    if (activeDoc) {
      const brand = appName(settings.language);
      document.title =
        settings.language === "en"
          ? `${activeDoc.title || "Untitled"} · ${brand}`
          : `${activeDoc.title || "未命名文章"} · ${brand} 本地版`;
    }
  }, [activeDoc?.title, settings.language]);

  // 当前文章的自定义 CSS 实时注入（非 Layer 样式，优先级高于主题）
  useEffect(() => {
    let styleEl = document.getElementById("mn-doc-custom-css") as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "mn-doc-custom-css";
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = activeDoc?.customCss || "";
  }, [activeDoc?.customCss]);

  /* ---------------- 保存机制 ---------------- */
  const scheduleSave = useCallback((doc: Doc) => {
    const timers = saveTimersRef.current;
    const existing = timers.get(doc.id);
    if (existing) window.clearTimeout(existing);
    if (!settingsRef.current.autoSave) {
      if (activeIdRef.current === doc.id) setSaveStatus("unsaved");
      return;
    }
    if (activeIdRef.current === doc.id) setSaveStatus("saving");
    const timer = window.setTimeout(async () => {
      timers.delete(doc.id);
      try {
        await putDoc(doc);
        savedSignaturesRef.current.set(doc.id, docSignature(doc));
        if (activeIdRef.current === doc.id) setSaveStatus("saved");
      } catch (err) {
        console.error("[浩Nice] 保存失败", err);
        if (activeIdRef.current === doc.id) setSaveStatus("error");
      }
    }, 450);
    timers.set(doc.id, timer);
  }, []);

  const saveDocImmediate = useCallback(async (doc: Doc) => {
    const existing = saveTimersRef.current.get(doc.id);
    if (existing) {
      window.clearTimeout(existing);
      saveTimersRef.current.delete(doc.id);
    }
    try {
      await putDoc(doc);
      savedSignaturesRef.current.set(doc.id, docSignature(doc));
    } catch (err) {
      console.error("[浩Nice] 立即保存失败", err);
      if (activeIdRef.current === doc.id) setSaveStatus("error");
    }
  }, []);

  const flushActive = useCallback(async () => {
    const doc = docsRef.current.find((d) => d.id === activeIdRef.current);
    if (!doc) return;
    await saveDocImmediate(doc);
  }, [saveDocImmediate]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") void flushActive();
    };
    const onBeforeUnload = () => {
      void flushActive();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [flushActive]);

  /* ---------------- 文档更新 ---------------- */
  const updateActive = useCallback(
    (patch: Partial<Doc>) => {
      const id = activeIdRef.current;
      const current = docsRef.current.find((d) => d.id === id);
      if (!current) return;
      const next: Doc = {...current, ...patch, updatedAt: Date.now()};
      if (patch.content !== undefined && !next.titleManual) {
        next.title = titleFromContent(patch.content);
      }
      const nextDocs = docsRef.current.map((d) => (d.id === id ? next : d));
      docsRef.current = nextDocs;
      setDocs(nextDocs);
      scheduleSave(next);
    },
    [scheduleSave]
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      const prev = settingsRef.current;
      const next: Settings = {...prev, ...patch};
      const languageChanged = !!patch.language && patch.language !== prev.language;
      settingsRef.current = next;
      setSettings(next);
      if (languageChanged) {
        // 语言切换需要重新挂载界面：先保存设置与当前文章，再重载窗口
        void (async () => {
          try {
            await setKV("settings", next);
            await flushActive();
          } catch {
            // ignore
          }
          window.location.reload();
        })();
        return;
      }
      if (patch.autoSave === false) setSaveStatus("unsaved");
      if (patch.autoSave === true) {
        const doc = docsRef.current.find((d) => d.id === activeIdRef.current);
        if (doc) scheduleSave(doc);
        else setSaveStatus("saved");
      }
      if (patch.viewMode && patch.viewMode !== "split") setFindOpen(false);
    },
    [flushActive, scheduleSave]
  );

  const createSnapshot = useCallback(
    async (label: string, docArg?: Doc, silent = false) => {
      const doc = docArg || docsRef.current.find((d) => d.id === activeIdRef.current);
      if (!doc) return;
      if (!doc.content.trim()) {
        if (!silent) notify("当前文章为空，暂无可保存的内容", "info");
        return;
      }
      const snap: Snapshot = {
        id: uid(),
        docId: doc.id,
        title: doc.title || "未命名文章",
        content: doc.content,
        themeId: doc.themeId,
        customCss: doc.customCss || "",
        label,
        createdAt: Date.now(),
      };
      try {
        await putSnapshot(snap, 30);
        const all = await loadAllSnapshots();
        applySnapshots(all);
        if (!silent) {
          notify(`已保存历史版本（${countWords(doc.content).words} 字）`, "success");
        }
      } catch (err) {
        console.error("[浩Nice] 创建快照失败", err);
        if (!silent) notify("历史版本保存失败，请检查本机存储空间", "error");
      }
    },
    [applySnapshots, notify]
  );

  const handleManualSave = useCallback(async () => {
    await flushActive();
    await createSnapshot("手动保存");
  }, [createSnapshot, flushActive]);

  // 每 90 秒自动备份一次有变化的文章
  useEffect(() => {
    if (loading) return;
    const timer = window.setInterval(() => {
      const doc = docsRef.current.find((d) => d.id === activeIdRef.current);
      if (!doc || !doc.content.trim()) return;
      const latest = snapshotsRef.current.find((s) => s.docId === doc.id);
      if (!latest || latest.content !== doc.content || latest.themeId !== doc.themeId) {
        void createSnapshot("自动备份", doc, true);
      }
    }, 90_000);
    return () => window.clearInterval(timer);
  }, [loading, createSnapshot]);

  /* ---------------- 文档库操作 ---------------- */
  const selectDoc = useCallback(
    (id: string) => {
      if (window.innerWidth <= 960) setMobileSidebarOpen(false);
      if (id === activeIdRef.current) return;
      const current = docsRef.current.find((d) => d.id === activeIdRef.current);
      if (current) void saveDocImmediate(current);
      activeIdRef.current = id;
      setActiveId(id);
      void setKV("activeDocId", id).catch(() => {});
      setSaveStatus(settingsRef.current.autoSave ? "saved" : "unsaved");
      setFindOpen(false);
    },
    [saveDocImmediate, updateSettings]
  );

  useEffect(() => {
    if (loading || !activeId) return;
    setOpenIds(prev => {
      const existing = new Set(docs.map(doc => doc.id));
      const valid = prev.filter(id => existing.has(id));
      if (!valid.includes(activeId)) valid.push(activeId);
      return valid.length === prev.length && valid.every((id,i)=>id===prev[i]) ? prev : valid;
    });
  }, [loading, activeId, docs]);

  useEffect(() => {
    if (!loading && openIds.length) void setKV("openDocIds", openIds).catch(() => {});
  }, [openIds, loading]);

  const closeTab = (id:string) => {
    if (openIds.length < 2) return;
    const index = openIds.indexOf(id);
    if (id === activeId) selectDoc(openIds[index+1] || openIds[index-1]);
    setOpenIds(ids => ids.filter(other => other !== id));
  };

  const newDoc = useCallback(() => {
    const themeId = getTheme(docsRef.current.find((d) => d.id === activeIdRef.current)?.themeId).id;
    const doc = createBlankDoc(themeId);
    const next = [doc, ...docsRef.current];
    applyDocs(next);
    activeIdRef.current = doc.id;
    setActiveId(doc.id);
    void setKV("activeDocId", doc.id).catch(() => {});
    savedSignaturesRef.current.set(doc.id, docSignature(doc));
    void putDoc(doc);
    setSaveStatus("saved");
    setFindOpen(false);
    if (window.innerWidth <= 960) setMobileSidebarOpen(false);
    notify("已新建空白文章", "info");
    window.setTimeout(() => editorRef.current?.focus(), 140);
  }, [applyDocs, notify, updateSettings]);

  const duplicateDoc = useCallback(
    (id: string) => {
      const src = docsRef.current.find((d) => d.id === id);
      if (!src) return;
      const now = Date.now();
      const copy: Doc = {
        ...src,
        id: uid(),
        title: `${src.title || "未命名文章"} 副本`,
        titleManual: true,
        favorite: false,
        createdAt: now,
        updatedAt: now,
      };
      const next = [copy, ...docsRef.current];
      applyDocs(next);
      savedSignaturesRef.current.set(copy.id, docSignature(copy));
      void putDoc(copy);
      const current = docsRef.current.find((d) => d.id === activeIdRef.current && d.id !== copy.id);
      if (current) void saveDocImmediate(current);
      activeIdRef.current = copy.id;
      setActiveId(copy.id);
      void setKV("activeDocId", copy.id).catch(() => {});
      setSaveStatus("saved");
      notify(`已复制为「${copy.title}」`, "success");
    },
    [applyDocs, notify, saveDocImmediate]
  );

  const toggleFavoriteDoc = useCallback(
    (id: string) => {
      const doc = docsRef.current.find((d) => d.id === id);
      if (!doc) return;
      const nextDoc: Doc = {...doc, favorite: !doc.favorite};
      const next = docsRef.current.map((d) => (d.id === id ? nextDoc : d));
      applyDocs(next);
      savedSignaturesRef.current.set(nextDoc.id, docSignature(nextDoc));
      void putDoc(nextDoc).catch(() => notify("收藏状态保存失败", "error"));
    },
    [applyDocs, notify]
  );

  const saveRename = useCallback(
    async (docId: string, title: string) => {
      const doc = docsRef.current.find((d) => d.id === docId);
      if (!doc) return;
      const nextDoc: Doc = {...doc, title, titleManual: true, updatedAt: Date.now()};
      const next = docsRef.current.map((d) => (d.id === docId ? nextDoc : d));
      applyDocs(next);
      savedSignaturesRef.current.set(docId, docSignature(nextDoc));
      await saveDocImmediate(nextDoc);
      setModal(null);
      notify("已重命名文章", "success");
    },
    [applyDocs, notify, saveDocImmediate]
  );

  const confirmDeleteDoc = useCallback(
    async (docId: string) => {
      const doc = docsRef.current.find((d) => d.id === docId);
      const timer = saveTimersRef.current.get(docId);
      if (timer) {
        window.clearTimeout(timer);
        saveTimersRef.current.delete(docId);
      }
      let next = docsRef.current.filter((d) => d.id !== docId);
      try {
        await deleteDocFromDB(docId);
      } catch (err) {
        console.error(err);
      }
      let nextActive = activeIdRef.current;
      if (activeIdRef.current === docId) {
        if (next.length === 0) {
          const seed = createBlankDoc(doc?.themeId || DEFAULT_THEME_ID);
          next = [seed];
          savedSignaturesRef.current.set(seed.id, docSignature(seed));
          await putDoc(seed);
        }
        nextActive = next[0].id;
      }
      applyDocs(next);
      applySnapshots(snapshotsRef.current.filter((s) => s.docId !== docId));
      if (nextActive !== activeIdRef.current) {
        activeIdRef.current = nextActive;
        setActiveId(nextActive);
        void setKV("activeDocId", nextActive).catch(() => {});
      }
      setSaveStatus(settingsRef.current.autoSave ? "saved" : "unsaved");
      setFindOpen(false);
      setModal(null);
      notify(`已删除「${doc?.title || "未命名文章"}」`, "info");
    },
    [applyDocs, applySnapshots, notify]
  );

  const applyTemplate = useCallback(
    async (template: TemplateItem) => {
      const themeId = getTheme(docsRef.current.find((d) => d.id === activeIdRef.current)?.themeId).id;
      const doc = createDocFromTemplate(template, themeId);
      const current = docsRef.current.find((d) => d.id === activeIdRef.current);
      if (current) void saveDocImmediate(current);
      const next = [doc, ...docsRef.current];
      applyDocs(next);
      savedSignaturesRef.current.set(doc.id, docSignature(doc));
      await putDoc(doc);
      activeIdRef.current = doc.id;
      setActiveId(doc.id);
      void setKV("activeDocId", doc.id).catch(() => {});
      setSaveStatus("saved");
      setFindOpen(false);
      if (window.innerWidth <= 960) setMobileSidebarOpen(false);
      notify(`已从「${template.name}」模板创建文章`, "success");
    },
    [applyDocs, notify, saveDocImmediate, updateSettings]
  );

  /* ---------------- 导入 / 导出 / 备份 ---------------- */
  const handleMarkdownInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;
    const imported: Doc[] = [];
    for (const file of files) {
      try {
        const content = await file.text();
        const title = file.name.replace(/\.(md|markdown|txt)$/i, "").trim() || "导入的文章";
        const base = createBlankDoc(getTheme(activeDoc?.themeId).id);
        imported.push({...base, title, titleManual: true, content});
      } catch (err) {
        console.error("读取文件失败", file.name, err);
      }
    }
    if (imported.length === 0) {
      notify("导入失败：无法读取所选文件", "error");
      return;
    }
    const current = docsRef.current.find((d) => d.id === activeIdRef.current);
    if (current) void saveDocImmediate(current);
    const next = [...imported, ...docsRef.current];
    for (const d of imported) {
      savedSignaturesRef.current.set(d.id, docSignature(d));
      await putDoc(d);
    }
    applyDocs(next);
    activeIdRef.current = imported[0].id;
    setActiveId(imported[0].id);
    void setKV("activeDocId", imported[0].id).catch(() => {});
    setSaveStatus("saved");
    setFindOpen(false);
    if (window.innerWidth <= 960) setMobileSidebarOpen(false);
    notify(
      imported.length === 1 ? `已导入「${imported[0].title}」` : `已导入 ${imported.length} 篇文章`,
      "success"
    );
  };

  const buildInlineFor = useCallback(async (doc: Doc, wechatSafe = false) => {
    const st = settingsRef.current;
    const renderedNow = renderMarkdown(doc.content, {
      macCode: st.macCode,
      showImgName: st.showImgName,
      linkToFootnote: st.linkToFootnote,
    });
    return buildInlineExport({
      html: renderedNow.html,
      themeId: doc.themeId,
      codeTheme: st.codeTheme,
      customCss: doc.customCss || "",
      fontSize: st.fontSize,
      lineHeight: st.lineHeight,
      wechatSafe,
      mathImages: st.mathImages,
      background: st.backgrounds?.[doc.themeId],
      whaleBgUrl: st.whaleBgUrl,
      seiyaBgUrl: st.seiyaBgUrl,
      judyBgUrl: st.judyBgUrl,
      shiryuBgUrl: st.shiryuBgUrl,
      pikachuBgUrl: st.pikachuBgUrl || "",
    });
  }, []);

  const handleCopyWechat = useCallback(async (approved?: InlineExportResult) => {
    const doc = docsRef.current.find((d) => d.id === activeIdRef.current);
    if (!doc) return;
    if (!doc.content.trim()) {
      notify("当前文章为空，先写点内容再复制吧", "info");
      return;
    }
    if (copying) return;
    setCopying(true);
    try {
      const inline = approved || await buildInlineFor(doc, true);
      if (!approved && (settingsRef.current.reviewCopy || settingsRef.current.mathImages)) {
        setReview(inline);
        return;
      }
      const res = await copyRichHtml(inline.html, inline.plainText);
      if (res.ok) {
        if (inline.hasLocalImages) {
          notify("已复制到剪贴板。文中含本地/相对路径图片，粘贴到公众号后如不显示，请替换为网络图片地址。", "warning");
        } else {
          notify(`已复制「${doc.title || "未命名文章"}」的排版内容，去公众号编辑器粘贴即可`, "success");
        }
      } else {
        notify("复制失败：请检查剪贴板权限，或改用「文件 → 导出 HTML」", "error");
      }
    } catch (err) {
      console.error("[浩Nice] 复制到公众号失败", err);
      notify(`复制失败：${err instanceof Error ? err.message : "未知错误"}`, "error");
    } finally {
      setCopying(false);
    }
  }, [buildInlineFor, copying, notify]);

  const handleExportMarkdown = useCallback(() => {
    const doc = docsRef.current.find((d) => d.id === activeIdRef.current);
    if (!doc) return;
    exportMarkdownFile(doc.content, doc.title || "未命名文章");
    notify("已导出 Markdown 文件", "success");
  }, [notify]);

  const handleExportHtml = useCallback(async () => {
    const doc = docsRef.current.find((d) => d.id === activeIdRef.current);
    if (!doc) return;
    if (!doc.content.trim()) {
      notify("当前文章为空，暂无可导出的内容", "info");
      return;
    }
    try {
      const inline = await buildInlineFor(doc);
      exportHtmlFile(inline.html, doc.title || "未命名文章");
      notify("已导出独立 HTML 文件（内联样式，可直接用浏览器打开）", "success");
    } catch (err) {
      console.error(err);
      notify("导出 HTML 失败，请重试", "error");
    }
  }, [buildInlineFor, notify]);

  const handleExportPdf = useCallback(async () => {
    const doc = docsRef.current.find((d) => d.id === activeIdRef.current);
    if (!doc) return;
    if (!doc.content.trim()) {
      notify("当前文章为空，暂无可导出的内容", "info");
      return;
    }
    try {
      const inline = await buildInlineFor(doc);
      const title = doc.title || "未命名文章";
      if (IS_DESKTOP && window.markniceDesktop) {
        notify("正在生成 PDF，请稍候…", "info");
        const res = await window.markniceDesktop.exportPdf({
          html: buildStandaloneHtml(inline.html, title),
          suggestedName: safeFileName(title),
        });
        if (res.ok) {
          notify(`PDF 已导出${res.filePath ? `：${res.filePath}` : ""}`, "success");
        } else if (!res.canceled) {
          notify(`导出 PDF 失败：${res.error || "未知错误"}`, "error");
        }
        return;
      }
      printHtml(inline.html, title);
      notify("已打开打印窗口，请选择「另存为 PDF」", "info");
    } catch (err) {
      console.error(err);
      notify("导出 PDF 失败，请重试", "error");
    }
  }, [buildInlineFor, notify]);

  const handleExportPng = useCallback(async (clipboard = false) => {
    const doc = docsRef.current.find((d) => d.id === activeIdRef.current);
    if (!doc) return;
    if (!doc.content.trim()) {
      notify("当前文章为空，暂无可导出的内容", "info");
      return;
    }
    if (exportingPng) return;
    setExportingPng(true);
    notify("正在生成长图，请稍候…", "info");
    const st = settingsRef.current;
    const width = st.previewWidth === "wide" ? 600 : 420;
    const host = document.createElement("div");
    host.style.cssText = `position:fixed;left:-9999px;top:0;width:${width}px;z-index:-1;background:#ffffff;`;
    const node = document.createElement("div");
    node.className = "nice-content mn-png-export";
    node.dataset.theme = doc.themeId;
    Object.assign(node.style,backgroundStyle(doc.themeId,st.backgrounds?.[doc.themeId]));
    node.dataset.codeTheme = st.codeTheme;
    node.style.setProperty("--nice-font-size", `${st.fontSize}px`);
    node.style.setProperty("--nice-line-height", String(st.lineHeight));
    node.innerHTML = renderMarkdown(doc.content, {
      macCode: st.macCode,
      showImgName: st.showImgName,
      linkToFootnote: st.linkToFootnote,
    }).html;
    host.appendChild(node);
    document.body.appendChild(host);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 200));
      const bg = window.getComputedStyle(node).backgroundColor;
      await exportElementAsPng(
        node,
        `${safeFileName(doc.title || "未命名文章")}.png`,
        bg && bg !== "rgba(0, 0, 0, 0)" ? bg : "#ffffff", clipboard
      );
      notify(clipboard ? "已复制带背景长图，可直接粘贴。图片中的文字不可编辑。" : "已导出长图 PNG", "success");
    } catch (err) {
      console.error("[浩Nice] 导出长图失败", err);
      notify("生成长图失败，可能是文章过长或图片跨域，建议改用「导出 PDF」", "error");
    } finally {
      host.remove();
      setExportingPng(false);
    }
  }, [exportingPng, notify]);

  const handleExportBackup = useCallback(() => {
    const payload: BackupPayload = {
      app: "marknice-local",
      version: 1,
      exportedAt: new Date().toISOString(),
      docs: docsRef.current,
      snapshots: snapshotsRef.current,
      settings: settingsRef.current,
    };
    const date = new Date().toISOString().slice(0, 10);
    downloadText(JSON.stringify(payload, null, 2), `HaoNice-backup-${date}.json`, "application/json;charset=utf-8");
    notify(`已导出全部备份（${docsRef.current.length} 篇文章、${snapshotsRef.current.length} 个历史版本）`, "success");
  }, [notify]);

  const handleBackupInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text) as Partial<BackupPayload>;
      if (!data || data.app !== "marknice-local" || !Array.isArray(data.docs)) {
        throw new Error("不是有效的 浩Nice 备份文件");
      }
      const importedDocs = data.docs.map(normalizeDoc).filter((d): d is Doc => !!d);
      if (importedDocs.length === 0) throw new Error("备份文件中没有可导入的文章");
      const importedSnaps = (Array.isArray(data.snapshots) ? data.snapshots : []).filter(
        (s): s is Snapshot =>
          !!s && typeof s === "object" && typeof (s as Snapshot).id === "string" && typeof (s as Snapshot).docId === "string" && typeof (s as Snapshot).content === "string"
      );
      await flushActive();
      // 如果当前仍是初始示例（例如刚清空过数据），直接用备份替换，避免出现重复的示例文章
      const currentDocs = docsRef.current;
      const isPristineSeeds =
        currentDocs.length === 2 &&
        currentDocs.every(
          (d) =>
            (d.title === "欢迎使用 浩Nice" && d.content === WELCOME_CONTENT) ||
            (d.title === "Markdown 语法速查" && d.content === SYNTAX_CONTENT)
        );
      const mergedDocs = isPristineSeeds ? [...importedDocs] : [...currentDocs];
      if (!isPristineSeeds) {
        for (const d of importedDocs) {
          const idx = mergedDocs.findIndex((x) => x.id === d.id);
          if (idx >= 0) mergedDocs[idx] = d;
          else mergedDocs.push(d);
        }
      }
      const mergedSnaps = isPristineSeeds ? [] : [...snapshotsRef.current];
      for (const s of importedSnaps) {
        if (!mergedSnaps.some((x) => x.id === s.id)) {
          mergedSnaps.push({
            ...s,
            title: typeof s.title === "string" ? s.title : "未命名文章",
            themeId: typeof s.themeId === "string" ? s.themeId : DEFAULT_THEME_ID,
            label: typeof s.label === "string" ? s.label : "导入备份",
            createdAt: typeof s.createdAt === "number" ? s.createdAt : Date.now(),
          });
        }
      }
      mergedSnaps.sort((a, b) => b.createdAt - a.createdAt);
      const nextSettings: Settings = {
        ...settingsRef.current,
        ...(data.settings && typeof data.settings === "object" ? data.settings : {}),
        articleTopics:Array.from(new Set([...(Array.isArray(settingsRef.current.articleTopics)?settingsRef.current.articleTopics:[]),
          ...(Array.isArray(data.settings?.articleTopics)?data.settings.articleTopics:[])])),
        favoriteThemes: Array.isArray(data.settings?.favoriteThemes)
          ? data.settings!.favoriteThemes
          : settingsRef.current.favoriteThemes,
      };
      await replaceAllData(mergedDocs, mergedSnaps);
      for (const d of mergedDocs) savedSignaturesRef.current.set(d.id, docSignature(d));
      applyDocs(mergedDocs);
      applySnapshots(mergedSnaps);
      settingsRef.current = nextSettings;
      setSettings(nextSettings);
      if (mergedDocs.length > 0 && !mergedDocs.some((d) => d.id === activeIdRef.current)) {
        activeIdRef.current = mergedDocs[0].id;
        setActiveId(mergedDocs[0].id);
        void setKV("activeDocId", mergedDocs[0].id).catch(() => {});
      }
      setSaveStatus("saved");
      notify(`备份导入成功：共恢复 ${importedDocs.length} 篇文章`, "success");
    } catch (err) {
      console.error("[浩Nice] 导入备份失败", err);
      notify(`导入失败：${err instanceof Error ? err.message : "文件格式不正确"}`, "error");
    }
  };

  /* ---------------- 样式 / 历史 / 主题 ---------------- */
  const handleChangeCustomCss = useCallback(
    (css: string) => {
      updateActive({customCss: css});
    },
    [updateActive]
  );

  const handleResetThemeStyle = useCallback(() => {
    updateActive({customCss: ""});
    notify("已重置当前文章的自定义 CSS", "info");
  }, [notify, updateActive]);

  const handleApplyTheme = useCallback(
    (themeId: string) => {
      updateActive({themeId});
    },
    [updateActive]
  );

  const handleToggleFavoriteTheme = useCallback(
    (themeId: string) => {
      const current = settingsRef.current.favoriteThemes;
      const next = current.includes(themeId) ? current.filter((id) => id !== themeId) : [...current, themeId];
      updateSettings({favoriteThemes: next});
    },
    [updateSettings]
  );

  const handleRestoreSnapshot = useCallback(
    async (snap: Snapshot) => {
      if (activeIdRef.current !== snap.docId) {
        const exists = docsRef.current.some((d) => d.id === snap.docId);
        if (!exists) {
          notify("对应的文章已不存在，无法恢复该版本", "error");
          return;
        }
        const current = docsRef.current.find((d) => d.id === activeIdRef.current);
        if (current) await saveDocImmediate(current);
        activeIdRef.current = snap.docId;
        setActiveId(snap.docId);
        void setKV("activeDocId", snap.docId).catch(() => {});
      }
      const current = docsRef.current.find((d) => d.id === snap.docId);
      if (current && current.content.trim() && current.content !== snap.content) {
        await createSnapshot("恢复前自动备份", current, true);
      }
      updateActive({
        content: snap.content,
        themeId: snap.themeId,
        customCss: snap.customCss || "",
        title: snap.title,
        titleManual: true,
      });
      setModal(null);
      notify(`已恢复到 ${formatFullDate(snap.createdAt)} 的版本`, "success");
    },
    [createSnapshot, notify, saveDocImmediate, updateActive]
  );

  const handleDeleteSnapshot = useCallback(
    async (snapshotId: string) => {
      try {
        await deleteSnapshotFromDB(snapshotId);
        applySnapshots(snapshotsRef.current.filter((s) => s.id !== snapshotId));
        notify("已删除该历史版本", "info");
      } catch (err) {
        console.error(err);
        notify("删除历史版本失败", "error");
      }
    },
    [applySnapshots, notify]
  );

  /* ---------------- 清空数据 ---------------- */
  const handleClearAll = useCallback(async () => {
    for (const t of saveTimersRef.current.values()) window.clearTimeout(t);
    saveTimersRef.current.clear();
    try {
      await clearAllData();
      const seeds = createSeedDocs();
      for (const d of seeds) {
        await putDoc(d);
        savedSignaturesRef.current.set(d.id, docSignature(d));
      }
      docsRef.current = seeds;
      setDocs(seeds);
      activeIdRef.current = seeds[0].id;
      setActiveId(seeds[0].id);
      snapshotsRef.current = [];
      setSnapshots([]);
      const def: Settings = {
        ...DEFAULT_SETTINGS,
        favoriteThemes: [...DEFAULT_SETTINGS.favoriteThemes],
      };
      settingsRef.current = def;
      setSettings(def);
      setSaveStatus("saved");
      setFindOpen(false);
      setFocusMode(false);
      setMobileSidebarOpen(false);
      setModal(null);
      await setKV("settings", def);
      await setKV("activeDocId", seeds[0].id);
      notify("已清空本地数据，并恢复到初始示例", "info");
    } catch (err) {
      console.error(err);
      notify("清空数据失败，请重试", "error");
    }
  }, [notify]);

  /* ---------------- 格式命令 ---------------- */
  const runFormat = useCallback(
    (cmd: FormatCommand) => {
      const view = editorRef.current;
      if (!view) {
        if (settingsRef.current.viewMode === "preview") {
          updateSettings({viewMode: "split"});
          setMobilePane("editor");
          window.setTimeout(() => {
            const v = editorRef.current;
            if (v) runFormatCommand(v, cmd);
          }, 160);
        } else {
          notify("请先切换到编辑视图", "info");
        }
        return;
      }
      runFormatCommand(view, cmd);
    },
    [notify, updateSettings]
  );

  const pickImage = useCallback(() => {
    const view = editorRef.current;
    if (!view) {
      notify("请先切换到编辑视图后再插入图片", "info");
      return;
    }
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) void insertImageFile(view, file, notify);
    };
    input.click();
  }, [notify]);

  /* ---------------- PWA 安装 ---------------- */
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = useCallback(async () => {
    if (IS_DESKTOP) {
      notify("当前已在 浩Nice 桌面版中运行，无需安装到浏览器", "info");
      return;
    }
    const prompt = installPrompt;
    if (!prompt) {
      notify(
        "在 Chrome / Edge 地址栏右侧点击「安装」图标，或在浏览器菜单中选择「安装 浩Nice / 创建快捷方式」，即可像桌面软件一样打开。",
        "info"
      );
      return;
    }
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") {
        notify("已安装到桌面，可以从桌面或开始菜单直接打开", "success");
        setInstallPrompt(null);
      }
    } catch (err) {
      console.error(err);
      notify("安装未完成，请使用浏览器菜单中的「安装应用」", "info");
    }
  }, [installPrompt, notify]);

  /* ---------------- 全局快捷键 ---------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === "s") {
        e.preventDefault();
        void handleManualSave();
        return;
      }
      if (mod && key === "f") {
        if (modal) return;
        if (settingsRef.current.viewMode === "preview") return;
        e.preventDefault();
        setFindOpen(true);
        return;
      }
      if (e.key === "Escape") {
        if (modal) return;
        if (findOpen) {
          setFindOpen(false);
          return;
        }
        if (focusMode) setFocusMode(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [findOpen, focusMode, handleManualSave, modal]);

  /* ---------------- 分栏拖动 ---------------- */
  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const workspace = workspaceRef.current;
    if (!workspace) return;
    const rect = workspace.getBoundingClientRect();
    const onMove = (ev: PointerEvent) => {
      const ratio = clamp((ev.clientX - rect.left) / rect.width, 0.28, 0.72);
      setEditorRatio(ratio);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.classList.remove("is-resizing");
    };
    document.body.classList.add("is-resizing");
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  /* ---------------- 预览渲染 ---------------- */
  const debouncedContent = useDebouncedValue(activeDoc?.content ?? "", 90, activeDoc?.id);
  const renderedHtml = useMemo(
    () =>
      renderMarkdown(debouncedContent, {
        macCode: settings.macCode,
        showImgName: settings.showImgName,
        linkToFootnote: settings.linkToFootnote,
      }).html,
    [debouncedContent, settings.macCode, settings.showImgName, settings.linkToFootnote]
  );

  /* ---------------- Actions ---------------- */
  const actions: AppActions = {
    newDoc,
    duplicateDoc,
    requestRename: (id) => setModal({type: "rename", docId: id}),
    requestDelete: (id) => setModal({type: "delete", docId: id}),
    toggleFavoriteDoc,
    selectDoc,
    applyTemplate,
    importMarkdown: () => markdownInputRef.current?.click(),
    exportMarkdown: handleExportMarkdown,
    exportHtml: () => void handleExportHtml(),
    exportPdf: () => void handleExportPdf(),
    exportPng: () => void handleExportPng(),
    copyPng: () => void handleExportPng(true),
    exportBackup: handleExportBackup,
    importBackup: () => backupInputRef.current?.click(),
    runFormat,
    pickImage,
    openTheme: () => setModal({type: "theme"}),
    openBackground: () => setModal({type: "background"}),
    openStyle: () => setModal({type: "style"}),
    openSettings: () => setModal({type: "settings"}),
    openHistory: () => setModal({type: "history"}),
    openHelp: (tab = "guide") => setModal({type: "help", tab}),
    openFind: () => {
      if (settingsRef.current.viewMode === "preview") return;
      setFindOpen(true);
    },
    toggleLinkToFootnote: () => {
      const next = !settingsRef.current.linkToFootnote;
      updateSettings({linkToFootnote: next});
      notify(`微信外链转脚注已${next ? "开启" : "关闭"}`, "info");
    },
    toggleSyncScroll: () => {
      const next = !settingsRef.current.syncScroll;
      updateSettings({syncScroll: next});
      notify(`同步滚动已${next ? "开启" : "关闭"}`, "info");
    },
    toggleFocus: () => setFocusMode((v) => !v),
    toggleFullPreview: () => {
      const doc = docsRef.current.find((d) => d.id === activeIdRef.current);
      if (!doc || !doc.content.trim()) {
        notify("当前文章为空，暂无可预览的内容", "info");
        return;
      }
      setModal({type: "fullPreview"});
    },
    setViewMode: (mode) => {
      updateSettings({viewMode: mode});
      if (mode === "preview") setMobilePane("preview");
      if (mode === "editor") setMobilePane("editor");
    },
    setPreviewWidth: (width) => updateSettings({previewWidth: width}),
    toggleSidebar: () => {
      if (isNarrow) setMobileSidebarOpen((v) => !v);
      else updateSettings({sidebarOpen: !settingsRef.current.sidebarOpen});
    },
    saveSnapshot: () => void handleManualSave(),
    copyWechat: () => void handleCopyWechat(),
    updateSettings,
    resetThemeStyle: handleResetThemeStyle,
    installApp: () => void handleInstall(),
    canInstall: !!installPrompt,
    isDesktop: IS_DESKTOP,
  };

  /* ---------------- 渲染 ---------------- */
  if (loading || !activeDoc) {
    return (
      <div className="app-splash">
        <BrandMark size={52} />
        <div className="splash-title">浩Nice 本地版</div>
        <div className="splash-sub">
          <Loader2 size={15} className="spin" /> 正在打开本地工作台…
        </div>
      </div>
    );
  }

  const renameDoc = modal?.type === "rename" ? docs.find((d) => d.id === modal.docId) : null;
  const deleteDoc = modal?.type === "delete" ? docs.find((d) => d.id === modal.docId) : null;
  const showEditor = settings.viewMode !== "preview";
  const showPreview = settings.viewMode !== "editor";
  const sidebarVisible = !focusMode && (isNarrow ? mobileSidebarOpen : settings.sidebarOpen);

  return (
    <div
      className={`app ${focusMode ? "focus-mode" : ""} ${sidebarVisible ? "sidebar-open" : "sidebar-closed"}`}
      data-appearance={settings.appearance}
    >
      {review && <CopyReview data={review} en={settings.language === "en"} close={() => setReview(null)}
        submit={result => {setReview(null); void handleCopyWechat(result);}} />}
      <TopBar
        activeDoc={activeDoc}
        settings={settings}
        theme={activeTheme}
        saveStatus={saveStatus}
        focusMode={focusMode}
        copying={copying}
        sidebarOpen={sidebarVisible}
        actions={actions}
      />

      <div className="app-body">
        {sidebarVisible && (
          <>
            <Sidebar en={settings.language==="en"} names={settings.articleTopics||[]}
              organize={(articleTopics,ids,target)=>{
                updateSettings({articleTopics});
                void setKV("settings",settingsRef.current).catch(()=>notify("主题保存失败","error"));
                const selected=new Set(ids);
                if(!selected.size)return;
                const next=docsRef.current.map(doc=>{
                  if(!selected.has(doc.id))return doc;
                  const moved={...doc,folder:target};
                  void saveDocImmediate(moved);
                  return moved;
                });
                applyDocs(next);
                if(selected.has(activeId))setSaveStatus("saved");
              }} docs={docs} activeId={activeDoc.id} actions={actions} />
            {isNarrow && <div className="sidebar-scrim" onClick={() => setMobileSidebarOpen(false)} />}
          </>
        )}

        <div
          className="document-area">
          {!focusMode && <DocumentTabs docs={docs} ids={openIds} active={activeId} select={selectDoc}
            close={closeTab} en={settings.language==="en"}/>}
        <div
          ref={workspaceRef}
          className={`workspace view-${settings.viewMode} mobile-pane-${mobilePane}`}
          style={{"--editor-ratio": `${editorRatio * 100}%`} as React.CSSProperties}
        >
          {settings.viewMode === "split" && (
            <div className="mobile-pane-switch" role="tablist" aria-label="切换编辑与预览">
              <button
                type="button"
                className={mobilePane === "editor" ? "active" : ""}
                onClick={() => setMobilePane("editor")}
              >
                <PenLine size={14} /> 编辑
              </button>
              <button
                type="button"
                className={mobilePane === "preview" ? "active" : ""}
                onClick={() => setMobilePane("preview")}
              >
                <Eye size={14} /> 预览
              </button>
            </div>
          )}

          {showEditor && (
            <EditorPane
              doc={activeDoc}
              settings={settings}
              actions={actions}
              editorRef={editorRef}
              findOpen={findOpen}
              onCloseFind={() => setFindOpen(false)}
              onChange={updateActive}
              onRenameTitle={(title) => updateActive({title, titleManual: true})}
              onNotify={notify}
            />
          )}

          {showEditor && showPreview && (
            <div
              className="pane-divider"
              role="separator"
              aria-orientation="vertical"
              aria-label="拖动调整编辑区与预览区宽度"
              title="拖动调整宽度，双击恢复均分"
              onPointerDown={startResize}
              onDoubleClick={() => setEditorRatio(0.5)}
            >
              <span />
            </div>
          )}

          {showPreview && (
            <PreviewPane
              doc={activeDoc}
              settings={settings}
              actions={actions}
              renderedHtml={renderedHtml}
              editorRef={editorRef}
            />
          )}

          {focusMode && (
            <button type="button" className="focus-exit-btn" onClick={() => setFocusMode(false)}>
              <Minimize2 size={14} /> 退出专注（Esc）
            </button>
          )}
        </div>
        </div>

      </div>

      {/* 隐藏的文件选择器 */}
      <input
        ref={markdownInputRef}
        type="file"
        accept=".md,.markdown,.txt,text/markdown,text/plain"
        multiple
        hidden
        onChange={(e) => void handleMarkdownInput(e)}
      />
      <input
        ref={backupInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => void handleBackupInput(e)}
      />

      {/* 弹窗 */}
      {modal?.type === "theme" && (
        <ThemeModal
          currentThemeId={activeDoc.themeId}
          backgrounds={settings.backgrounds}
          favoriteThemes={settings.favoriteThemes}
          onApply={handleApplyTheme}
          onToggleFavorite={handleToggleFavoriteTheme}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "background" && (
        <BackgroundModal doc={activeDoc} settings={settings} save={updateSettings} close={() => setModal(null)}/>
      )}
      {modal?.type === "style" && (
        <StyleModal
          doc={activeDoc}
          settings={settings}
          theme={activeTheme}
          onChangeCustomCss={handleChangeCustomCss}
          onUpdateSettings={updateSettings}
          onNotify={notify}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "settings" && (
        <SettingsModal
          settings={settings}
          docsCount={docs.length}
          snapshotsCount={snapshots.length}
          canInstall={!!installPrompt}
          onUpdateSettings={updateSettings}
          onExportBackup={handleExportBackup}
          onImportBackup={() => {
            backupInputRef.current?.click();
          }}
          onClearAll={() => setModal({type: "clearData"})}
          onInstall={() => void handleInstall()}
          isDesktop={IS_DESKTOP}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "history" && (
        <HistoryModal
          doc={activeDoc}
          snapshots={snapshots}
          onRestore={(snap) => void handleRestoreSnapshot(snap)}
          onDelete={(id) => void handleDeleteSnapshot(id)}
          onCreate={() => void createSnapshot("手动保存")}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "help" && (
        <HelpModal
          initialTab={modal.tab}
          canInstall={!!installPrompt}
          onInstall={() => void handleInstall()}
          isDesktop={IS_DESKTOP}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "rename" && renameDoc && (
        <RenameModal
          doc={renameDoc}
          onSave={(title) => void saveRename(renameDoc.id, title)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "delete" && (
        <ConfirmModal
          title="删除文章"
          message={
            <>
              确定要删除
              <strong>「{deleteDoc?.title || "未命名文章"}」</strong>
              吗？该文章及其全部历史版本将被永久删除，无法恢复。
            </>
          }
          confirmLabel="删除文章"
          tone="danger"
          onConfirm={() => {
            if (deleteDoc) void confirmDeleteDoc(deleteDoc.id);
            else setModal(null);
          }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "clearData" && (
        <ConfirmModal
          title="清空全部本地数据"
          message={
            <>
              此操作会删除当前应用中的<strong>全部文章、历史版本和设置</strong>，并恢复到初始示例状态，且无法撤销。
              建议先在「文件 → 导出全部备份」中保存一份备份。
            </>
          }
          confirmLabel="清空全部数据"
          tone="danger"
          onConfirm={() => void handleClearAll()}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "fullPreview" && (
        <FullPreview
          doc={activeDoc}
          settings={settings}
          renderedHtml={renderedHtml}
          theme={activeTheme}
          actions={actions}
          onClose={() => setModal(null)}
        />
      )}

      <Toast toast={toast} onClose={closeToast} />
    </div>
  );
}
