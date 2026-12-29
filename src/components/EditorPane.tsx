import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import CodeMirror from "@uiw/react-codemirror";
import type {EditorView} from "@codemirror/view";
import type {LucideIcon} from "lucide-react";
import {EditorView as CMView} from "@codemirror/view";
import {
  Bold,
  ChevronDown,
  ChevronUp,
  Code,
  FileCode2,
  FileText,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  MoreHorizontal,
  Quote,
  Redo2,
  Replace,
  Search,
  Sigma,
  Sparkles,
  Strikethrough,
  Table2,
  Undo2,
  X,
} from "lucide-react";
import type {AppActions} from "../lib/actions";
import type {Doc, Settings} from "../lib/types";
import {CommandPalette} from "./CommandPalette";
import {ResearchTools} from "./ResearchTools";
import type {FormatCommand} from "../lib/editor";
import {buildEditorExtensions, runFormatCommand} from "../lib/editor";
import {countWords, readingMinutes} from "../lib/utils";
import type {ToastTone} from "./Toast";

interface EditorPaneProps {
  doc: Doc;
  settings: Settings;
  actions: AppActions;
  editorRef: React.MutableRefObject<EditorView | null>;
  findOpen: boolean;
  onCloseFind: () => void;
  onChange: (patch: Partial<Doc>) => void;
  onRenameTitle: (title: string) => void;
  onNotify: (message: string, tone?: ToastTone) => void;
}

interface ToolButtonProps {
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  onClick: () => void;
  active?: boolean;
}

const ToolButton: React.FC<ToolButtonProps> = ({icon: Icon, label, shortcut, onClick, active}) => (
  <button
    type="button"
    className={`tool-btn ${active ? "active" : ""}`}
    title={shortcut ? `${label}（${shortcut}）` : label}
    aria-label={label}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
  >
    <Icon size={16} />
  </button>
);

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("读取图片失败"));
    reader.readAsDataURL(file);
  });

export const insertImageFile = async (
  view: EditorView,
  file: File,
  onNotify: EditorPaneProps["onNotify"],
  pos?: number
) => {
  if (!file.type.startsWith("image/")) return;
  if (file.size > 12 * 1024 * 1024) {
    onNotify("图片超过 12MB，建议压缩后再插入", "warning");
    return;
  }
  try {
    const dataUrl = await fileToDataUrl(file);
    const alt = (file.name || "图片").replace(/\.[^.]+$/, "").replace(/[[\]()]/g, "") || "图片";
    const insert = `![${alt}](${dataUrl})`;
    const current = view.state.selection.main;
    const from = pos ?? current.from;
    const to = pos ?? current.to;
    view.dispatch({
      changes: {from, to, insert},
      selection: {anchor: from + insert.length},
      scrollIntoView: true,
    });
    onNotify("已插入本地图片。本地图片（Base64）可正常预览和导出，复制到公众号时建议替换为网络图片地址。", "info");
  } catch {
    onNotify("图片读取失败，请重试", "error");
  }
};

export const EditorPane: React.FC<EditorPaneProps> = ({
  doc,
  settings,
  actions,
  editorRef,
  findOpen,
  onCloseFind,
  onChange,
  onRenameTitle,
  onNotify,
}) => {
  const localViewRef = useRef<EditorView | null>(null);
  const [cursor, setCursor] = useState({line: 1, col: 1, selected: 0});
  const [palette,showPalette]=useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  // 查找替换状态
  const [query, setQuery] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [matchIndex, setMatchIndex] = useState(0);
  const [notice, setNotice] = useState("");
  const findInputRef = useRef<HTMLInputElement>(null);

  const run = useCallback(
    (cmd: FormatCommand) => {
      const view = localViewRef.current || editorRef.current;
      if (!view) {
        onNotify("请先切换到编辑视图", "info");
        return;
      }
      runFormatCommand(view, cmd);
    },
    [editorRef, onNotify]
  );

  const onCursor = useCallback((line: number, col: number, selected: number) => {
    setCursor({line, col, selected});
  }, []);

  const extensions = useMemo(
    () =>
      buildEditorExtensions({
        dark: settings.appearance === "dark",
        fontSize: settings.editorFontSize,
        showLineNumbers: settings.showLineNumbers,
        placeholderText: settings.language === "en" ? "Write your Markdown here…" : "在这里写下你的 Markdown 内容…",
        onCursor,
      }),
    [settings.appearance, settings.editorFontSize, settings.showLineNumbers, settings.language, onCursor]
  );

  const imageEvents = useMemo(
    () =>
      CMView.domEventHandlers({
        paste(event, view) {
          const files = Array.from(event.clipboardData?.files || []).filter((f) => f.type.startsWith("image/"));
          if (files.length === 0) return false;
          event.preventDefault();
          files.forEach((file) => {
            void insertImageFile(view, file, onNotify);
          });
          return true;
        },
        drop(event, view) {
          const files = Array.from(event.dataTransfer?.files || []).filter((f) => f.type.startsWith("image/"));
          if (files.length === 0) return false;
          event.preventDefault();
          const pos = view.posAtCoords({x: event.clientX, y: event.clientY});
          files.forEach((file) => {
            void insertImageFile(view, file, onNotify, pos ?? undefined);
          });
          return true;
        },
      }),
    [onNotify]
  );

  const positions = useRef(new Map<string, number>());
  const allExtensions = useMemo(() => [...extensions, imageEvents, CMView.domEventHandlers({
    keydown(event){
      if((event.ctrlKey||event.metaKey)&&event.shiftKey&&event.key.toLowerCase()==="p"){
        event.preventDefault();showPalette(true);return true;
      }
      return false;
    }
  }), CMView.updateListener.of(update=>{
    if (update.selectionSet || update.docChanged) positions.current.set(doc.id,update.state.selection.main.head);
  })], [extensions, imageEvents,doc.id]);

  useEffect(() => {
    if (editorRef.current !== localViewRef.current) editorRef.current = localViewRef.current;
    return () => {
      if (editorRef.current === localViewRef.current) editorRef.current = null;
    };
  }, [doc.id, editorRef]);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [moreOpen]);

  // 打开查找栏时聚焦，并带入编辑器中的单行选区
  useEffect(() => {
    if (!findOpen) {
      setNotice("");
      return;
    }
    const view = localViewRef.current;
    if (view) {
      const {from, to} = view.state.selection.main;
      if (to > from) {
        const selected = view.state.doc.sliceString(from, to);
        if (selected.length <= 80 && !selected.includes("\n")) setQuery(selected);
      }
    }
    const timer = window.setTimeout(() => {
      findInputRef.current?.focus();
      findInputRef.current?.select();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [findOpen]);

  const matches = useMemo(() => {
    if (!query) return [] as {from: number; to: number}[];
    const source = caseSensitive ? doc.content : doc.content.toLowerCase();
    const needle = caseSensitive ? query : query.toLowerCase();
    const result: {from: number; to: number}[] = [];
    let start = 0;
    while (start <= source.length) {
      const idx = source.indexOf(needle, start);
      if (idx === -1) break;
      result.push({from: idx, to: idx + needle.length});
      start = idx + Math.max(1, needle.length);
    }
    return result;
  }, [doc.content, query, caseSensitive]);

  useEffect(() => {
    setMatchIndex((idx) => (matches.length === 0 ? 0 : Math.min(idx, matches.length - 1)));
  }, [matches.length]);

  const selectMatch = useCallback(
    (index: number, focusEditor = false) => {
      const view = localViewRef.current;
      const match = matches[index];
      if (!view || !match) return;
      view.dispatch({
        selection: {anchor: match.from, head: match.to},
        scrollIntoView: true,
      });
      if (focusEditor) view.focus();
    },
    [matches]
  );

  const gotoMatch = (delta: number) => {
    if (matches.length === 0) return;
    const next = (matchIndex + delta + matches.length) % matches.length;
    setMatchIndex(next);
    selectMatch(next);
  };

  const replaceCurrent = () => {
    const view = localViewRef.current;
    if (!view || matches.length === 0) return;
    const match = matches[matchIndex] || matches[0];
    view.dispatch({
      changes: {from: match.from, to: match.to, insert: replaceText},
      selection: {anchor: match.from + replaceText.length},
      scrollIntoView: true,
    });
    setNotice(`已替换 1 处`);
  };

  const replaceAll = () => {
    const view = localViewRef.current;
    if (!view || matches.length === 0) return;
    const changes = matches.map((m) => ({from: m.from, to: m.to, insert: replaceText}));
    view.dispatch({changes, scrollIntoView: true});
    setNotice(`已替换 ${matches.length} 处`);
  };

  const insertNetworkImage = () => {
    const view = localViewRef.current;
    if (!view) return;
    const {from, to} = view.state.selection.main;
    const insert = "![图片描述](https://)";
    const urlStart = from + insert.indexOf("https://");
    view.dispatch({
      changes: {from, to, insert},
      selection: {anchor: urlStart, head: urlStart + 8},
      scrollIntoView: true,
    });
    view.focus();
  };

  const stats = useMemo(() => countWords(doc.content), [doc.content]);
  const minutes = readingMinutes(stats.words);
  const activeMatchText = matches.length > 0 ? `${matchIndex + 1}/${matches.length}` : "0/0";

  return (
    <section className="editor-pane" aria-label="Markdown 编辑器">
      <div className="editor-titlebar">
        <FileText size={16} className="editor-title-icon" />
        <input
          className="doc-title-input"
          value={doc.title}
          onChange={(e) => onRenameTitle(e.target.value)}
          placeholder="给文章起个标题…"
          aria-label="文章标题"
          spellCheck={false}
        />
        <span className="editor-title-hint">Markdown</span>
      </div>

      <div className="editor-toolbar" role="toolbar" aria-label="格式工具栏">
        <div className="tool-group">
          <ToolButton icon={Undo2} label="撤销" shortcut="Ctrl+Z" onClick={() => run("undo")} />
          <ToolButton icon={Redo2} label="重做" shortcut="Ctrl+Y" onClick={() => run("redo")} />
        </div>
        <span className="tool-sep" />
        <div className="tool-group">
          <ToolButton icon={Heading2} label="二级标题" onClick={() => run("h2")} />
          <ToolButton icon={Bold} label="粗体" shortcut="Ctrl+B" onClick={() => run("bold")} />
          <ToolButton icon={Italic} label="斜体" shortcut="Ctrl+I" onClick={() => run("italic")} />
          <ToolButton icon={Code} label="行内代码" shortcut="Ctrl+E" onClick={() => run("inlineCode")} />
        </div>
        <span className="tool-sep" />
        <div className="tool-group">
          <ToolButton icon={List} label="无序列表" onClick={() => run("ul")} />
          <ToolButton icon={ListOrdered} label="有序列表" onClick={() => run("ol")} />
        </div>
        <span className="tool-sep" />
        <div className="tool-group">
          <ToolButton icon={Link2} label="链接" shortcut="Ctrl+K" onClick={() => run("link")} />
          <ToolButton icon={ImageIcon} label="插入本地图片" onClick={actions.pickImage} />
          <ToolButton icon={Table2} label="表格" onClick={() => run("table")} />
          <ToolButton icon={FileCode2} label="代码块" onClick={() => run("codeBlock")} />
        </div>
        <span className="tool-sep" />
        <div className="tool-group more-group" ref={moreRef}>
          <button
            type="button"
            className={`tool-btn tool-more-btn ${moreOpen ? "active" : ""}`}
            title="插入更多内容"
            aria-label="插入更多内容"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setMoreOpen((v) => !v)}
          >
            <MoreHorizontal size={16} />
            <ChevronDown size={12} />
          </button>
          {moreOpen && (
            <div className="tool-dropdown tool-dropdown-wide" role="menu">
              <button className="tool-dropdown-item" type="button" onClick={()=>{setMoreOpen(false);showPalette(true);}}>
                <Sparkles size={15}/> {settings.language==="en"?"Writing commands":"写作命令"}
              </button>
              <button
                type="button"
                className="tool-dropdown-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setMoreOpen(false);
                  run("h1");
                }}
              >
                <Heading1 size={15} /> 一级标题
              </button>
              <button
                type="button"
                className="tool-dropdown-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setMoreOpen(false);
                  run("h3");
                }}
              >
                <Heading3 size={15} /> 三级标题
              </button>
              <button
                type="button"
                className="tool-dropdown-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setMoreOpen(false);
                  run("strike");
                }}
              >
                <Strikethrough size={15} /> 删除线
              </button>
              <button
                type="button"
                className="tool-dropdown-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setMoreOpen(false);
                  run("quote");
                }}
              >
                <Quote size={15} /> 引用
              </button>
              <button
                type="button"
                className="tool-dropdown-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setMoreOpen(false);
                  run("task");
                }}
              >
                <ListChecks size={15} /> 任务清单
              </button>
              <div className="tool-dropdown-divider" />
              <button
                type="button"
                className="tool-dropdown-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setMoreOpen(false);
                  run("hr");
                }}
              >
                <Minus size={15} /> 分割线
              </button>
              <button
                type="button"
                className="tool-dropdown-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setMoreOpen(false);
                  run("math");
                }}
              >
                <Sigma size={15} /> 数学公式
              </button>
              <button
                type="button"
                className="tool-dropdown-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setMoreOpen(false);
                  run("toc");
                }}
              >
                <List size={15} /> 目录 [TOC]
              </button>
              <button
                type="button"
                className="tool-dropdown-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setMoreOpen(false);
                  run("ruby");
                }}
              >
                <Sparkles size={15} /> 注音
              </button>
              <button
                type="button"
                className="tool-dropdown-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setMoreOpen(false);
                  insertNetworkImage();
                }}
              >
                <ImageIcon size={15} /> 网络图片
              </button>
            </div>
          )}
        </div>
        <div className="toolbar-spacer" />
        <ResearchTools view={localViewRef} en={settings.language==="en"}/>
        <button
          type="button"
          className={`tool-text-btn ${findOpen ? "active" : ""}`}
          onClick={() => (findOpen ? onCloseFind() : actions.openFind())}
          title="查找替换（Ctrl+F）"
        >
          <Search size={14} />
          <span>查找</span>
        </button>
      </div>

      {palette && localViewRef.current && <CommandPalette settings={settings} view={localViewRef.current}
        close={()=>{showPalette(false);requestAnimationFrame(()=>localViewRef.current?.focus());}}/>}
      <div className="editor-body">
        <CodeMirror
          key={doc.id}
          value={doc.content}
          height="100%"
          className="mn-codemirror"
          theme="none"
          basicSetup={false}
          extensions={allExtensions}
          onCreateEditor={(view) => {
            localViewRef.current = view;
            const saved = positions.current.get(doc.id);
            if (saved !== undefined) requestAnimationFrame(()=>{
              if (localViewRef.current===view && view.dom.isConnected) {
                view.dispatch({selection:{anchor:Math.min(saved,view.state.doc.length)},scrollIntoView:true});
              }
            });
            editorRef.current = view;
          }}
          onChange={(value) => onChange({content: value})}
        />

        {findOpen && (
          <div className="find-bar" role="search" aria-label="查找替换">
            <div className="find-row">
              <div className="find-input-wrap">
                <Search size={14} className="find-icon" />
                <input
                  ref={findInputRef}
                  className="find-input"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setMatchIndex(0);
                    setNotice("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      gotoMatch(e.shiftKey ? -1 : 1);
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      onCloseFind();
                      localViewRef.current?.focus();
                    }
                  }}
                  placeholder="查找内容…"
                  aria-label="查找内容"
                />
                <span className="find-count">{activeMatchText}</span>
              </div>
              <button
                type="button"
                className={`find-toggle ${caseSensitive ? "active" : ""}`}
                onClick={() => setCaseSensitive((v) => !v)}
                title="区分大小写"
              >
                Aa
              </button>
              <button type="button" className="find-icon-btn" onClick={() => gotoMatch(-1)} title="上一个（Shift+Enter）">
                <ChevronUp size={16} />
              </button>
              <button type="button" className="find-icon-btn" onClick={() => gotoMatch(1)} title="下一个（Enter）">
                <ChevronDown size={16} />
              </button>
              <button
                type="button"
                className="find-icon-btn"
                onClick={() => {
                  onCloseFind();
                  localViewRef.current?.focus();
                }}
                title="关闭（Esc）"
              >
                <X size={16} />
              </button>
            </div>
            <div className="find-row replace-row">
              <div className="find-input-wrap">
                <Replace size={14} className="find-icon" />
                <input
                  className="find-input"
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      replaceCurrent();
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      onCloseFind();
                    }
                  }}
                  placeholder="替换为…"
                  aria-label="替换为"
                />
              </div>
              <button type="button" className="find-action-btn" onClick={replaceCurrent} disabled={matches.length === 0}>
                替换
              </button>
              <button type="button" className="find-action-btn" onClick={replaceAll} disabled={matches.length === 0}>
                全部替换
              </button>
            </div>
            {notice && <div className="find-notice">{notice}</div>}
          </div>
        )}
      </div>

      <footer className="editor-statusbar">
        <div className="status-left">
          <span>{`行数：${stats.lines}`}</span>
          <span>{`字数：${stats.words}`}</span>
          <span>{`字符数：${stats.chars}`}</span>
          <span className="status-hide-sm">{`预计阅读 ${minutes} 分钟`}</span>
        </div>
        <div className="status-right">
          {cursor.selected > 0 && <span>{`已选择 ${cursor.selected} 个字符`}</span>}
          <span>{`行 ${cursor.line}，列 ${cursor.col}`}</span>
          <span className="status-hide-sm">UTF-8</span>
        </div>
      </footer>
    </section>
  );
};
