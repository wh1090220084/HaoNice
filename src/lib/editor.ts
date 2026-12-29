import {EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, dropCursor, highlightSpecialChars, placeholder, rectangularSelection, crosshairCursor} from "@codemirror/view";
import {EditorState, Prec} from "@codemirror/state";
import {defaultKeymap, history, historyKeymap, indentWithTab, redo, undo} from "@codemirror/commands";
import {markdown, markdownLanguage} from "@codemirror/lang-markdown";
import {languages} from "@codemirror/language-data";
import {HighlightStyle, bracketMatching, indentOnInput, syntaxHighlighting} from "@codemirror/language";
import {closeBrackets, closeBracketsKeymap} from "@codemirror/autocomplete";
import {tags} from "@lezer/highlight";
import type {Extension} from "@codemirror/state";

/* =========================================================
   编辑器主题与高亮
   ========================================================= */
export const buildEditorTheme = (dark: boolean, fontSize: number): Extension =>
  EditorView.theme(
    {
      "&": {
        height: "100%",
        backgroundColor: "transparent",
        color: dark ? "#d9dde6" : "#2b303b",
        fontSize: `${fontSize}px`,
      },
      ".cm-scroller": {
        fontFamily:
          '"JetBrains Mono", "Cascadia Code", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace',
        lineHeight: "1.78",
        overflow: "auto",
        padding: "14px 0 36px",
      },
      ".cm-content": {
        caretColor: dark ? "#ff9d8a" : "#e8604c",
        padding: "0 18px 0 6px",
      },
      ".cm-line": {
        padding: "0 8px 0 6px",
      },
      ".cm-gutters": {
        backgroundColor: "transparent",
        border: "none",
        color: dark ? "#4d5566" : "#b3b9c6",
        paddingLeft: "10px",
      },
      ".cm-lineNumbers .cm-gutterElement": {
        minWidth: "28px",
        padding: "0 8px 0 0",
        fontSize: "0.86em",
      },
      ".cm-activeLine": {
        backgroundColor: dark ? "rgba(255,255,255,0.035)" : "rgba(31,35,41,0.035)",
      },
      ".cm-activeLineGutter": {
        backgroundColor: "transparent",
        color: dark ? "#aab2c5" : "#5d6577",
      },
      "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": {
        backgroundColor: dark ? "rgba(232,96,76,0.34)" : "rgba(232,96,76,0.2)",
      },
      ".cm-cursor, .cm-dropCursor": {
        borderLeftColor: dark ? "#ff9d8a" : "#e8604c",
        borderLeftWidth: "2px",
      },
      "&.cm-focused": {outline: "none"},
      ".cm-placeholder": {
        color: dark ? "#5f6778" : "#a9afbb",
        fontStyle: "normal",
      },
      ".cm-matchingBracket": {
        backgroundColor: "rgba(232,96,76,0.15)",
        outline: "none",
      },
      ".cm-nonmatchingBracket": {
        backgroundColor: "rgba(232,96,76,0.2)",
      },
    },
    {dark}
  );

const lightHighlight = HighlightStyle.define([
  {tag: tags.heading1, color: "#c2412d", fontWeight: "700", fontSize: "1.12em"},
  {tag: [tags.heading2, tags.heading3], color: "#b83a28", fontWeight: "700"},
  {tag: [tags.heading4, tags.heading5, tags.heading6], color: "#9a4a3a", fontWeight: "600"},
  {tag: tags.strong, color: "#1f2329", fontWeight: "700"},
  {tag: tags.emphasis, fontStyle: "italic", color: "#7a4b9c"},
  {tag: tags.strikethrough, textDecoration: "line-through", color: "#8a91a0"},
  {tag: tags.link, color: "#2563eb", textDecoration: "underline"},
  {tag: tags.url, color: "#4b7bd6"},
  {tag: tags.monospace, color: "#c2412d"},
  {tag: tags.quote, color: "#7a8190", fontStyle: "italic"},
  {tag: tags.list, color: "#d95945", fontWeight: "600"},
  {tag: tags.meta, color: "#9aa1ae"},
  {tag: tags.processingInstruction, color: "#9aa1ae"},
  {tag: tags.comment, color: "#9aa1ae", fontStyle: "italic"},
  {tag: tags.keyword, color: "#b83a8f"},
  {tag: tags.string, color: "#2f8f5b"},
  {tag: tags.number, color: "#3b6fd4"},
  {tag: tags.bool, color: "#3b6fd4"},
  {tag: tags.tagName, color: "#8b5cf6"},
  {tag: tags.attributeName, color: "#b45309"},
  {tag: tags.function(tags.variableName), color: "#2563eb"},
]);

const darkHighlight = HighlightStyle.define([
  {tag: tags.heading1, color: "#ff9d8a", fontWeight: "700", fontSize: "1.12em"},
  {tag: [tags.heading2, tags.heading3], color: "#ffb09e", fontWeight: "700"},
  {tag: [tags.heading4, tags.heading5, tags.heading6], color: "#e6b8ab", fontWeight: "600"},
  {tag: tags.strong, color: "#ffffff", fontWeight: "700"},
  {tag: tags.emphasis, fontStyle: "italic", color: "#c4b5fd"},
  {tag: tags.strikethrough, textDecoration: "line-through", color: "#7d8598"},
  {tag: tags.link, color: "#7db4ff", textDecoration: "underline"},
  {tag: tags.url, color: "#7db4ff"},
  {tag: tags.monospace, color: "#ff9d8a"},
  {tag: tags.quote, color: "#8d95a8", fontStyle: "italic"},
  {tag: tags.list, color: "#ff9d8a", fontWeight: "600"},
  {tag: tags.meta, color: "#6e778b"},
  {tag: tags.processingInstruction, color: "#6e778b"},
  {tag: tags.comment, color: "#6e778b", fontStyle: "italic"},
  {tag: tags.keyword, color: "#e58bd0"},
  {tag: tags.string, color: "#8fd6a8"},
  {tag: tags.number, color: "#8ab4ff"},
  {tag: tags.bool, color: "#8ab4ff"},
  {tag: tags.tagName, color: "#b9a5ff"},
  {tag: tags.attributeName, color: "#ffc27a"},
  {tag: tags.function(tags.variableName), color: "#7db4ff"},
]);

export const buildHighlight = (dark: boolean): Extension =>
  syntaxHighlighting(dark ? darkHighlight : lightHighlight);

/* =========================================================
   编辑器命令
   ========================================================= */
export type FormatCommand =
  | "h1"
  | "h2"
  | "h3"
  | "bold"
  | "italic"
  | "strike"
  | "inlineCode"
  | "codeBlock"
  | "quote"
  | "ul"
  | "ol"
  | "task"
  | "link"
  | "image"
  | "table"
  | "hr"
  | "math"
  | "toc"
  | "ruby"
  | "undo"
  | "redo";

const focus = (view: EditorView) => {
  view.focus();
  return true;
};

export const toggleWrap = (
  view: EditorView,
  prefix: string,
  suffix = prefix,
  placeholderText = "文本"
): boolean => {
  const {from, to} = view.state.selection.main;
  const doc = view.state.doc;
  const selected = doc.sliceString(from, to);
  if (selected.length >= prefix.length + suffix.length && selected.startsWith(prefix) && selected.endsWith(suffix)) {
    const inner = selected.slice(prefix.length, selected.length - suffix.length);
    view.dispatch({
      changes: {from, to, insert: inner},
      selection: {anchor: from, head: from + inner.length},
      scrollIntoView: true,
    });
    return focus(view);
  }
  // 空选区时，尝试取消紧邻的包裹
  if (from === to) {
    const before = doc.sliceString(Math.max(0, from - prefix.length), from);
    const after = doc.sliceString(to, Math.min(doc.length, to + suffix.length));
    if (before === prefix && after === suffix) {
      view.dispatch({
        changes: [
          {from: from - prefix.length, to: from, insert: ""},
          {from: to, to: to + suffix.length, insert: ""},
        ],
        selection: {anchor: from - prefix.length},
      });
      return focus(view);
    }
  }
  const text = selected || placeholderText;
  const insert = `${prefix}${text}${suffix}`;
  view.dispatch({
    changes: {from, to, insert},
    selection: {anchor: from + prefix.length, head: from + prefix.length + text.length},
    scrollIntoView: true,
  });
  return focus(view);
};

const applyLineTransform = (
  view: EditorView,
  transform: (lines: string[]) => string[]
): boolean => {
  const {from, to} = view.state.selection.main;
  const doc = view.state.doc;
  const startLine = doc.lineAt(from);
  const endLine = doc.lineAt(to);
  const blockFrom = startLine.from;
  const blockTo = endLine.to;
  const originalLines = doc.sliceString(blockFrom, blockTo).split("\n");
  const nextLines = transform(originalLines);
  const nextText = nextLines.join("\n");
  const added = nextText.length - (blockTo - blockFrom);
  view.dispatch({
    changes: {from: blockFrom, to: blockTo, insert: nextText},
    selection: {anchor: Math.max(blockFrom, Math.min(blockTo + added, from + added))},
    scrollIntoView: true,
  });
  return focus(view);
};

export const setHeading = (view: EditorView, level: 1 | 2 | 3 | 4 | 5 | 6): boolean =>
  applyLineTransform(view, (lines) => {
    const hashes = "#".repeat(level);
    const nonEmpty = lines.filter((l) => l.trim().length > 0);
    const allMatch = nonEmpty.length > 0 && nonEmpty.every((l) => new RegExp(`^#{${level}}\\s+`).test(l));
    if (allMatch) {
      return lines.map((l) => l.replace(new RegExp(`^#{${level}}\\s+`), ""));
    }
    return lines.map((l) => {
      if (!l.trim()) return l;
      return `${hashes} ${l.replace(/^#{1,6}\s+/, "")}`;
    });
  });

export const toggleQuote = (view: EditorView): boolean =>
  applyLineTransform(view, (lines) => {
    const nonEmpty = lines.filter((l) => l.trim().length > 0);
    const allQuoted = nonEmpty.length > 0 && nonEmpty.every((l) => /^>\s?/.test(l));
    if (allQuoted) return lines.map((l) => l.replace(/^>\s?/, ""));
    return lines.map((l) => `> ${l}`);
  });

export const toggleUnorderedList = (view: EditorView): boolean =>
  applyLineTransform(view, (lines) => {
    const nonEmpty = lines.filter((l) => l.trim().length > 0);
    const allMatch = nonEmpty.length > 0 && nonEmpty.every((l) => /^[-*+]\s+(?!\[[ xX]\])/.test(l));
    if (allMatch) return lines.map((l) => l.replace(/^[-*+]\s+/, ""));
    return lines.map((l) => l.replace(/^(\d+\.|[-*+])\s+/, "").replace(/^/, "- "));
  });

export const toggleOrderedList = (view: EditorView): boolean =>
  applyLineTransform(view, (lines) => {
    const nonEmpty = lines.filter((l) => l.trim().length > 0);
    const allMatch = nonEmpty.length > 0 && nonEmpty.every((l) => /^\d+\.\s+/.test(l));
    if (allMatch) return lines.map((l) => l.replace(/^\d+\.\s+/, ""));
    let n = 1;
    return lines.map((l) => `${n++}. ${l.replace(/^(\d+\.|[-*+])\s+/, "")}`);
  });

export const toggleTaskList = (view: EditorView): boolean =>
  applyLineTransform(view, (lines) => {
    const nonEmpty = lines.filter((l) => l.trim().length > 0);
    const allMatch = nonEmpty.length > 0 && nonEmpty.every((l) => /^[-*+]\s+\[[ xX]\]\s+/.test(l));
    if (allMatch) return lines.map((l) => l.replace(/^[-*+]\s+\[[ xX]\]\s+/, ""));
    return lines.map((l) => `- [ ] ${l.replace(/^(\d+\.|[-*+])\s+(\[[ xX]\]\s+)?/, "")}`);
  });

export const insertBlock = (
  view: EditorView,
  text: string,
  selectStart?: number,
  selectEnd?: number
): boolean => {
  const {from, to} = view.state.selection.main;
  const doc = view.state.doc;
  const before = doc.sliceString(0, from);
  const after = doc.sliceString(to);
  let pre = "";
  if (before.length > 0) {
    if (before.endsWith("\n\n")) pre = "";
    else if (before.endsWith("\n")) pre = "\n";
    else pre = "\n\n";
  }
  let post = "\n";
  if (after.length > 0) {
    if (after.startsWith("\n\n")) post = "\n";
    else if (after.startsWith("\n")) post = "\n";
    else post = "\n\n";
  }
  const insert = `${pre}${text}${post}`;
  const base = from + pre.length;
  const anchor = base + (selectStart ?? text.length);
  const head = base + (selectEnd ?? selectStart ?? text.length);
  view.dispatch({
    changes: {from, to, insert},
    selection: {anchor, head},
    scrollIntoView: true,
  });
  return focus(view);
};

export const insertLink = (view: EditorView): boolean => {
  const {from, to} = view.state.selection.main;
  const selected = view.state.doc.sliceString(from, to);
  const label = selected || "链接文字";
  const insert = `[${label}](https://)`;
  const urlStart = from + 1 + label.length + 2;
  view.dispatch({
    changes: {from, to, insert},
    selection: {anchor: urlStart, head: urlStart + 8},
    scrollIntoView: true,
  });
  return focus(view);
};

export const insertImage = (view: EditorView, url: string, alt = "图片描述"): boolean => {
  const {from, to} = view.state.selection.main;
  const insert = `![${alt}](${url})`;
  const start = from + 2;
  view.dispatch({
    changes: {from, to, insert},
    selection: url ? {anchor: from + insert.length} : {anchor: start, head: start + alt.length},
    scrollIntoView: true,
  });
  return focus(view);
};

export const insertCodeBlock = (view: EditorView): boolean => {
  const {from, to} = view.state.selection.main;
  const selected = view.state.doc.sliceString(from, to);
  const code = selected || "在此输入代码";
  const text = "```\n" + code + "\n```";
  const start = 4;
  const end = 4 + code.length;
  const doc = view.state.doc;
  const before = doc.sliceString(0, from);
  const after = doc.sliceString(to);
  const pre = before.length === 0 ? "" : before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
  const post = after.length === 0 ? "\n" : after.startsWith("\n\n") ? "\n" : after.startsWith("\n") ? "\n" : "\n\n";
  const insert = `${pre}${text}${post}`;
  const base = from + pre.length;
  view.dispatch({
    changes: {from, to, insert},
    selection: {anchor: base + start, head: base + end},
    scrollIntoView: true,
  });
  return focus(view);
};

export const insertTable = (view: EditorView): boolean => {
  const table = ["| 列一 | 列二 | 列三 |", "| :--- | :---: | ---: |", "| 内容 | 内容 | 内容 |", "| 内容 | 内容 | 内容 |"].join("\n");
  return insertBlock(view, table);
};

export const insertMathBlock = (view: EditorView): boolean => {
  const text = "$$\n\n$$";
  return insertBlock(view, text, 3, 3);
};

export const insertRuby = (view: EditorView): boolean => {
  const {from, to} = view.state.selection.main;
  const selected = view.state.doc.sliceString(from, to) || "文字";
  const insert = `{${selected}|拼音}`;
  const start = from + 1 + selected.length + 1;
  view.dispatch({
    changes: {from, to, insert},
    selection: {anchor: start, head: start + 2},
    scrollIntoView: true,
  });
  return focus(view);
};

export const runFormatCommand = (view: EditorView, cmd: FormatCommand): boolean => {
  switch (cmd) {
    case "h1":
      return setHeading(view, 1);
    case "h2":
      return setHeading(view, 2);
    case "h3":
      return setHeading(view, 3);
    case "bold":
      return toggleWrap(view, "**", "**", "粗体文字");
    case "italic":
      return toggleWrap(view, "*", "*", "斜体文字");
    case "strike":
      return toggleWrap(view, "~~", "~~", "删除线文字");
    case "inlineCode":
      return toggleWrap(view, "`", "`", "代码");
    case "codeBlock":
      return insertCodeBlock(view);
    case "quote":
      return toggleQuote(view);
    case "ul":
      return toggleUnorderedList(view);
    case "ol":
      return toggleOrderedList(view);
    case "task":
      return toggleTaskList(view);
    case "link":
      return insertLink(view);
    case "image":
      return insertImage(view, "");
    case "table":
      return insertTable(view);
    case "hr":
      return insertBlock(view, "---");
    case "math":
      return insertMathBlock(view);
    case "toc":
      return insertBlock(view, "[TOC]");
    case "ruby":
      return insertRuby(view);
    case "undo":
      undo(view);
      return focus(view);
    case "redo":
      redo(view);
      return focus(view);
    default:
      return false;
  }
};

/* =========================================================
   扩展集合
   ========================================================= */
export interface EditorExtensionOptions {
  dark: boolean;
  fontSize: number;
  showLineNumbers: boolean;
  placeholderText?: string;
  onShortcut?: (cmd: FormatCommand) => boolean;
  onCursor?: (line: number, col: number, selected: number) => void;
}

export const buildEditorExtensions = (opts: EditorExtensionOptions): Extension[] => {
  const customKeys = Prec.high(
    keymap.of([
      {
        key: "Mod-b",
        preventDefault: true,
        run: (view) => (opts.onShortcut ? opts.onShortcut("bold") : runFormatCommand(view, "bold")),
      },
      {
        key: "Mod-i",
        preventDefault: true,
        run: (view) => (opts.onShortcut ? opts.onShortcut("italic") : runFormatCommand(view, "italic")),
      },
      {
        key: "Mod-k",
        preventDefault: true,
        run: (view) => (opts.onShortcut ? opts.onShortcut("link") : runFormatCommand(view, "link")),
      },
      {
        key: "Mod-e",
        preventDefault: true,
        run: (view) => (opts.onShortcut ? opts.onShortcut("inlineCode") : runFormatCommand(view, "inlineCode")),
      },
      {
        key: "Mod-Shift-x",
        preventDefault: true,
        run: (view) => (opts.onShortcut ? opts.onShortcut("strike") : runFormatCommand(view, "strike")),
      },
    ])
  );

  const extensions: Extension[] = [
    customKeys,
    history(),
    drawSelection(),
    dropCursor(),
    EditorState.allowMultipleSelections.of(true),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    highlightActiveLine(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    rectangularSelection(),
    crosshairCursor(),
    EditorView.lineWrapping,
    markdown({base: markdownLanguage, codeLanguages: languages}),
    placeholder(opts.placeholderText || "在这里写下你的 Markdown 内容…"),
    keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
    buildEditorTheme(opts.dark, opts.fontSize),
    buildHighlight(opts.dark),
  ];
  if (opts.showLineNumbers) extensions.push(lineNumbers());
  if (opts.onCursor) {
    extensions.push(
      EditorView.updateListener.of((update) => {
        if (update.selectionSet || update.docChanged) {
          const sel = update.state.selection.main;
          const line = update.state.doc.lineAt(sel.head);
          opts.onCursor?.(line.number, sel.head - line.from + 1, Math.abs(sel.to - sel.from));
        }
      })
    );
  }
  return extensions;
};
