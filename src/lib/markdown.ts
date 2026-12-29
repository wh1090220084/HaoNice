import MarkdownIt from "markdown-it";
import katexModule from "@vscode/markdown-it-katex";
import footnote from "markdown-it-footnote";
import taskLists from "markdown-it-task-lists";
import hljs from "highlight.js";
import DOMPurify from "dompurify";

// @vscode/markdown-it-katex 的默认导出在部分打包环境下为 { default: fn }
const katexPlugin = (katexModule as unknown as {default?: unknown}).default || katexModule;

export interface HeadingItem {
  level: number;
  text: string;
  id: string;
}

export interface RenderOptions {
  macCode?: boolean;
  showImgName?: boolean;
  linkToFootnote?: boolean;
}

export interface RenderResult {
  html: string;
  headings: HeadingItem[];
}

interface RenderEnv {
  headings: HeadingItem[];
  macCode: boolean;
  showImgName: boolean;
  linkToFootnote: boolean;
}

const ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => ESCAPE_MAP[c] || c);

const md: MarkdownIt = new MarkdownIt({
  html: true,
  linkify: true,
  breaks: false,
  typographer: false,
});

md.use(katexPlugin as never, {throwOnError: false, strict: "ignore"});
md.use(footnote as never);
md.use(taskLists as never, {enabled: false, label: false, labelAfter: true});

/* ---------------- 自定义渲染规则 ---------------- */

// 标题：自动生成锚点并收集目录
md.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const inline = tokens[idx + 1];
  const renderEnv = env as RenderEnv;
  const level = Number(token.tag.slice(1));
  const raw = inline && inline.type === "inline" ? inline.content : "";
  const text = raw
    .replace(/<[^>]+>/g, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .trim();
  const id = `mn-h-${renderEnv.headings.length + 1}`;
  renderEnv.headings.push({level, text, id});
  token.attrSet("id", id);
  return self.renderToken(tokens, idx, options);
};

// 代码块：带标题栏、语言标签与复制按钮
md.renderer.rules.fence = (tokens, idx, _options, env) => {
  const token = tokens[idx];
  const renderEnv = env as RenderEnv;
  const info = token.info ? md.utils.unescapeAll(token.info).trim() : "";
  const language = (info.split(/\s+/g)[0] || "").toLowerCase();
  const code = token.content.replace(/\n$/, "");
  let highlighted = "";
  let label = language || "text";
  if (language && hljs.getLanguage(language)) {
    try {
      highlighted = hljs.highlight(code, {language, ignoreIllegals: true}).value;
    } catch {
      highlighted = escapeHtml(code);
    }
  } else {
    if (language) label = language;
    highlighted = escapeHtml(code);
  }
  const mac = renderEnv.macCode;
  return (
    `<div class="code-block ${mac ? "mac" : "plain"}" data-lang="${escapeHtml(label)}">` +
    `<div class="code-head">` +
    `<span class="code-dots"><i></i><i></i><i></i></span>` +
    `<span class="code-lang">${escapeHtml(label)}</span>` +
    `<button class="code-copy" type="button">复制</button>` +
    `</div>` +
    `<pre class="hljs"><code class="language-${escapeHtml(label)}">${highlighted}</code></pre>` +
    `</div>`
  );
};

// 图片：支持 =宽x高 语法、figure/figcaption 包装
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const renderEnv = env as RenderEnv;
  const src = token.attrGet("src") || "";
  const title = token.attrGet("title") || "";
  const alt = self.renderInlineAsText(token.children || [], options, env);
  let style = "";
  const sizeMatch = title.match(/^=size=(\d*%?)x(\d*%?)$/);
  if (sizeMatch) {
    const [, w, h] = sizeMatch;
    if (w) style += `width:${w};max-width:100%;`;
    if (h) style += `height:${h};`;
    if (w && !h) style += "height:auto;";
  }
  const caption = renderEnv.showImgName && alt ? `<figcaption>${escapeHtml(alt)}</figcaption>` : "";
  return (
    `<figure class="md-figure">` +
    `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${style ? ` style="${style}"` : ""} loading="lazy">` +
    `${caption}</figure>`
  );
};

// 链接：外链新窗口打开
const defaultLinkOpen =
  md.renderer.rules.link_open ||
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const href = token.attrGet("href") || "";
  if (/^https?:\/\//i.test(href)) {
    token.attrSet("target", "_blank");
    token.attrSet("rel", "noopener noreferrer");
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};

/* ---------------- Markdown 预处理 ---------------- */

const replaceRuby = (segment: string): string =>
  segment.replace(/\{([^{}|\n<>]+)\|([^{}|\n<>]+)\}/g, (_m, text: string, pinyin: string) => {
    return `<ruby>${text}<rt>${pinyin}</rt></ruby>`;
  });

const transformRubyLine = (line: string): string => {
  // 跳过行内代码片段
  let result = "";
  let buffer = "";
  let inCode = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "`") {
      if (!inCode) {
        result += replaceRuby(buffer);
        buffer = "";
        inCode = true;
      } else {
        buffer += ch;
        inCode = false;
        result += buffer;
        buffer = "";
        continue;
      }
      result += ch;
    } else if (inCode) {
      buffer += ch;
    } else {
      buffer += ch;
    }
  }
  if (inCode) result += buffer;
  else result += replaceRuby(buffer);
  return result;
};

export const preprocessMarkdown = (markdown: string): string => {
  const src = markdown.replace(/\r\n?/g, "\n");
  const lines = src.split("\n");
  let inFence = false;
  let fenceMarker = "";
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceMarker = marker;
      } else if (marker === fenceMarker) {
        inFence = false;
      }
      out.push(line);
      continue;
    }
    if (inFence) {
      out.push(line);
      continue;
    }
    let next = line;
    // [TOC] 目录占位
    if (/^\s*\[TOC\]\s*$/i.test(next)) {
      out.push("[[MN_TOC_PLACEHOLDER]]");
      continue;
    }
    // 图片尺寸语法：![alt](url =150x150)
    next = next.replace(/!\[([^\]]*)\]\(([^)\s]+)\s+=(\d*%?x\d*%?)\)/g, '![$1]($2 "=size=$3")');
    // 注音语法：{文字|拼音}
    next = transformRubyLine(next);
    out.push(next);
  }
  return out.join("\n");
};

/* ---------------- 目录 / 外链脚注 ---------------- */

export const buildTocHtml = (headings: HeadingItem[]): string => {
  let items = headings.filter((h) => h.level >= 2 && h.level <= 4);
  if (items.length === 0) items = headings.filter((h) => h.level === 1);
  if (items.length === 0) return "";
  const rows = items
    .map(
      (h) =>
        `<li class="toc-l${h.level}"><a href="#${h.id}">${escapeHtml(h.text || "未命名标题")}</a></li>`
    )
    .join("");
  return `<nav class="md-toc"><div class="md-toc-title">目录</div><ul>${rows}</ul></nav>`;
};

const convertExternalLinks = (html: string): string => {
  const container = document.createElement("div");
  container.innerHTML = html;
  const links = Array.from(container.querySelectorAll("a[href]"));
  const refs: string[] = [];
  for (const a of links) {
    const href = a.getAttribute("href") || "";
    if (!/^https?:\/\//i.test(href)) continue;
    if (a.closest(".footnotes") || a.closest(".ref-links") || a.closest(".md-toc")) continue;
    let index = refs.indexOf(href);
    if (index === -1) {
      refs.push(href);
      index = refs.length - 1;
    }
    const span = document.createElement("span");
    span.className = "md-link-ref";
    span.innerHTML = `${a.innerHTML}<sup>[${index + 1}]</sup>`;
    a.replaceWith(span);
  }
  if (refs.length > 0) {
    const sec = document.createElement("section");
    sec.className = "ref-links";
    const title = document.createElement("div");
    title.className = "ref-links-title";
    title.textContent = "参考链接";
    const ol = document.createElement("ol");
    for (const url of refs) {
      const li = document.createElement("li");
      li.textContent = url;
      ol.appendChild(li);
    }
    sec.appendChild(title);
    sec.appendChild(ol);
    container.appendChild(sec);
  }
  return container.innerHTML;
};

/* ---------------- 主渲染函数 ---------------- */

const SANITIZE_CONFIG = {
  ADD_ATTR: ["target", "rel", "loading", "disabled", "checked", "type", "encoding"],
  ADD_TAGS: ["annotation", "semantics"],
  FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "style", "link", "meta"],
  FORBID_ATTR: ["onerror", "onclick", "onload", "onmouseover", "onfocus", "oninput"],
  ALLOW_DATA_ATTR: true,
};

export const renderMarkdown = (markdown: string, options: RenderOptions = {}): RenderResult => {
  const env: RenderEnv = {
    headings: [],
    macCode: options.macCode !== false,
    showImgName: options.showImgName === true,
    linkToFootnote: options.linkToFootnote === true,
  };
  const preprocessed = preprocessMarkdown(markdown || "");
  let html: string;
  try {
    html = md.render(preprocessed, env);
  } catch (err) {
    console.error("[浩Nice] Markdown 渲染失败", err);
    html = `<p>${escapeHtml(markdown)}</p>`;
  }
  const toc = buildTocHtml(env.headings);
  html = html
    .replace(/<p>\s*\[\[MN_TOC_PLACEHOLDER\]\]\s*<\/p>/g, toc)
    .replace(/\[\[MN_TOC_PLACEHOLDER\]\]/g, toc);
  if (env.linkToFootnote) {
    try {
      html = convertExternalLinks(html);
    } catch (err) {
      console.error("[浩Nice] 外链转脚注失败", err);
    }
  }
  try {
    html = DOMPurify.sanitize(html, SANITIZE_CONFIG) as unknown as string;
  } catch (err) {
    console.error("[浩Nice] HTML 清理失败", err);
  }
  return {html, headings: env.headings};
};

export const stripHtml = (html: string): string => {
  const div = document.createElement("div");
  div.innerHTML = html;
  return (div.textContent || "").replace(/\s+/g, " ").trim();
};
