import {backgroundStyle, type Background} from "./background";
import {escapeHtml} from "./markdown";
import {downloadBlob, downloadText, safeFileName} from "./utils";

/* =========================================================
   样式收集
   ========================================================= */
export const collectStyleText = (): string => {
  let out = "";
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      // 构建后 CSS 位于 /assets/ 下，字体等相对地址需要以样式表位置为基准解析
      const base = sheet.href ? new URL(".", sheet.href).href : document.baseURI;
      for (const rule of Array.from(rules)) {
        let text = rule.cssText;
        text = text.replace(/url\((['"]?)\.\/([^)'"]+)\1\)/g, (_m, quote: string, path: string) => {
          return `url(${quote}${base}${path}${quote})`;
        });
        out += `${text}\n`;
      }
    } catch {
      // 跨域样式表无法读取，直接跳过（本应用不使用外链样式）
    }
  }
  return out;
};

const sanitizeStyleTag = (css: string): string => css.replace(/<\/style/gi, "<\\/style");

/* =========================================================
   计算样式 -> 内联样式
   ========================================================= */
const SIDES = ["Top", "Right", "Bottom", "Left"] as const;

const px = (v: string): number => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

const buildInlineStyle = (el: Element, isRoot: boolean): string => {
  const tag = el.tagName.toLowerCase();
  const cs = window.getComputedStyle(el);
  const inKatexRoot = el.closest(".katex");
  const katexInner = !!inKatexRoot && el !== inKatexRoot && !el.classList.contains("katex-display");
  const decls: string[] = [];
  const add = (prop: string, value: string | null | undefined) => {
    if (value === null || value === undefined) return;
    const v = value.trim();
    if (!v) return;
    decls.push(`${prop}:${v}`);
  };
  const addIf = (prop: string, value: string, defaults: string[] = ["none", "normal", "auto", "0px"]) => {
    if (!value) return;
    if (defaults.includes(value)) return;
    add(prop, value);
  };

  // 布局与盒模型
  add("display", cs.display);
  add("box-sizing", cs.boxSizing);
  if (cs.display === "flex" || cs.display === "inline-flex") {
    add("flex-direction", cs.flexDirection);
    add("flex-wrap", cs.flexWrap);
    add("justify-content", cs.justifyContent);
    add("align-items", cs.alignItems);
    addIf("gap", cs.gap, ["normal", "0px"]);
  }
  if (cs.flexGrow && cs.flexGrow !== "0") add("flex-grow", cs.flexGrow);
  if (cs.flexShrink && cs.flexShrink !== "1") add("flex-shrink", cs.flexShrink);
  if (cs.flexBasis && cs.flexBasis !== "auto" && cs.flexBasis !== "0%") add("flex-basis", cs.flexBasis);
  if (cs.alignSelf && cs.alignSelf !== "auto") add("align-self", cs.alignSelf);

  // 字体与文本
  add("color", cs.color);
  add("font-family", cs.fontFamily);
  add("font-size", cs.fontSize);
  add("font-weight", cs.fontWeight);
  add("font-style", cs.fontStyle);
  add("line-height", cs.lineHeight);
  if (cs.letterSpacing !== "normal") add("letter-spacing", cs.letterSpacing);
  addIf("text-align", cs.textAlign, ["start", "auto", "left"].slice(isRoot ? 0 : 2));
  if (cs.textIndent !== "0px") add("text-indent", cs.textIndent);
  if (cs.textTransform !== "none") add("text-transform", cs.textTransform);
  if (cs.textDecorationLine && cs.textDecorationLine !== "none") {
    add("text-decoration-line", cs.textDecorationLine);
    add("text-decoration-color", cs.textDecorationColor);
    if (cs.textDecorationStyle && cs.textDecorationStyle !== "solid") {
      add("text-decoration-style", cs.textDecorationStyle);
    }
    if (cs.textUnderlineOffset && cs.textUnderlineOffset !== "auto") {
      add("text-underline-offset", cs.textUnderlineOffset);
    }
  }
  if (cs.textShadow && cs.textShadow !== "none") add("text-shadow", cs.textShadow);
  if (cs.wordSpacing !== "normal" && cs.wordSpacing !== "0px") add("word-spacing", cs.wordSpacing);
  if (cs.wordBreak !== "normal") add("word-break", cs.wordBreak);
  if (cs.overflowWrap && cs.overflowWrap !== "normal") add("overflow-wrap", cs.overflowWrap);
  if (cs.whiteSpace && cs.whiteSpace !== "normal") add("white-space", cs.whiteSpace);
  if (cs.verticalAlign && cs.verticalAlign !== "baseline") add("vertical-align", cs.verticalAlign);

  // 背景
  if (cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent") {
    add("background-color", cs.backgroundColor);
  }
  if (cs.backgroundImage && cs.backgroundImage !== "none") {
    add("background-image", cs.backgroundImage);
    add("background-repeat", cs.backgroundRepeat || "repeat");
    if (cs.backgroundSize && cs.backgroundSize !== "auto") add("background-size", cs.backgroundSize);
    if (cs.backgroundPosition && cs.backgroundPosition !== "0% 0%" && cs.backgroundPosition !== "0px 0px") {
      add("background-position", cs.backgroundPosition);
    }
  }

  // 外边距 / 内边距
  // 图片与居中收缩块（display:table / inline-block）在 iframe 中计算出的 auto 边距是固定像素，
  // 复制到更窄的手机屏幕会错位；这里改回 auto 以保持响应式居中。
  const centeredAutoMargin =
    tag === "img" ||
    ((cs.display === "table" || cs.display === "inline-block" || cs.display === "table-caption") &&
      px(cs.marginLeft) > 0 &&
      cs.marginLeft === cs.marginRight);
  add("margin-top", cs.marginTop);
  add("margin-right", centeredAutoMargin ? "auto" : cs.marginRight);
  add("margin-bottom", cs.marginBottom);
  add("margin-left", centeredAutoMargin ? "auto" : cs.marginLeft);
  add("padding-top", cs.paddingTop);
  add("padding-right", cs.paddingRight);
  add("padding-bottom", cs.paddingBottom);
  add("padding-left", cs.paddingLeft);

  // 边框
  for (const side of SIDES) {
    const width = cs.getPropertyValue(`border-${side.toLowerCase()}-width`);
    const style = cs.getPropertyValue(`border-${side.toLowerCase()}-style`);
    const color = cs.getPropertyValue(`border-${side.toLowerCase()}-color`);
    if (style && style !== "none" && px(width) > 0) {
      add(`border-${side.toLowerCase()}`, `${width} ${style} ${color}`);
    }
  }
  const radii = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius];
  if (radii.some((r) => r && r !== "0px")) add("border-radius", radii.join(" "));
  if (cs.boxShadow && cs.boxShadow !== "none") add("box-shadow", cs.boxShadow);

  // 尺寸
  if (tag === "img") {
    const inlineW = (el as HTMLElement).style.width;
    const inlineH = (el as HTMLElement).style.height;
    if (inlineW) add("width", inlineW);
    if (inlineH) add("height", inlineH);
    else add("height", "auto");
    add("max-width", "100%");
  } else if (tag === "table") {
    add("width", "100%");
    add("border-collapse", cs.borderCollapse);
    if (cs.borderSpacing && cs.borderSpacing !== "0px") add("border-spacing", cs.borderSpacing);
  } else if (katexInner) {
    addIf("width", cs.width, ["auto"]);
    addIf("height", cs.height, ["auto"]);
    if (cs.position && cs.position !== "static") {
      add("position", cs.position);
      addIf("top", cs.top, ["auto", "0px"]);
      addIf("left", cs.left, ["auto", "0px"]);
      addIf("right", cs.right, ["auto", "0px"]);
      addIf("bottom", cs.bottom, ["auto", "0px"]);
    }
  } else if (tag === "i" || tag === "hr") {
    addIf("width", cs.width, ["auto"]);
    addIf("height", cs.height, ["auto"]);
  }

  // 其它
  if (cs.opacity && cs.opacity !== "1") add("opacity", cs.opacity);
  if (cs.overflowX && cs.overflowX !== "visible") add("overflow-x", cs.overflowX);
  if (cs.overflowY && cs.overflowY !== "visible") add("overflow-y", cs.overflowY);
  if (tag === "li" || tag === "ul" || tag === "ol") {
    add("list-style-type", cs.listStyleType);
    add("list-style-position", cs.listStylePosition);
  }
  if (cs.maxWidth && cs.maxWidth !== "none" && tag !== "img") add("max-width", cs.maxWidth);

  return decls.join(";");
};

const ALLOWED_ATTRS = new Set(["href", "src", "alt", "title", "colspan", "rowspan", "start", "style"]);

const stripAttributes = (el: Element): void => {
  for (const attr of Array.from(el.attributes)) {
    if (!ALLOWED_ATTRS.has(attr.name.toLowerCase())) el.removeAttribute(attr.name);
  }
};

/* =========================================================
   公众号兼容处理
   1) 列表：原生 ul/ol/li（尤其 li 内含 p 的松散列表）会被公众号编辑器
      拆散，导出前转换成带悬挂缩进标记的 section 结构
   2) 公式：KaTeX 的绝对定位 span 会被公众号过滤，复制时降级为可读文本
   ========================================================= */
const LIST_BLOCK_TAGS = new Set([
  "BLOCKQUOTE",
  "PRE",
  "TABLE",
  "FIGURE",
  "DIV",
  "SECTION",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "HR",
]);

const findDirectCheckbox = (li: Element): HTMLInputElement | null => {
  for (const child of Array.from(li.children)) {
    if (child.tagName === "INPUT" && (child as HTMLInputElement).type === "checkbox") {
      return child as HTMLInputElement;
    }
    if (child.tagName === "P") {
      for (const inner of Array.from(child.children)) {
        if (inner.tagName === "INPUT" && (inner as HTMLInputElement).type === "checkbox") {
          return inner as HTMLInputElement;
        }
      }
    }
  }
  return null;
};

const normalizeTocList = (toc: Element, doc: Document): void => {
  toc.querySelectorAll("ul").forEach((ul) => {
    const frag = doc.createDocumentFragment();
    Array.from(ul.children).forEach((li) => {
      if (li.tagName !== "LI") return;
      const section = doc.createElement("section");
      section.className = "md-li md-li-toc";
      const levelMatch = (li.getAttribute("class") || "").match(/toc-l(\d)/);
      const level = levelMatch ? parseInt(levelMatch[1], 10) : 2;
      const indent = Math.max(0, level - 2);
      if (indent > 0) section.style.marginLeft = `${indent * 1.15}em`;
      while (li.firstChild) section.appendChild(li.firstChild);
      frag.appendChild(section);
    });
    ul.replaceWith(frag);
  });
};

const normalizeListElement = (list: Element, depth: number, doc: Document): DocumentFragment => {
  const frag = doc.createDocumentFragment();
  const isOrdered = list.tagName === "OL";
  const startAttr = parseInt(list.getAttribute("start") || "1", 10);
  let counter = Number.isFinite(startAttr) ? startAttr : 1;
  const isTaskList = list.classList.contains("contains-task-list");

  for (const li of Array.from(list.children)) {
    if (li.tagName !== "LI") continue;
    const taskInput = findDirectCheckbox(li);
    const isTask = isTaskList || li.classList.contains("task-list-item") || !!taskInput;

    const primaryNodes: Node[] = [];
    const continuationNodes: Node[][] = [];
    const nestedLists: Element[] = [];
    const otherBlocks: Element[] = [];
    let hasPrimary = false;

    for (const node of Array.from(li.childNodes)) {
      if (node.nodeType === 3) {
        const text = node.textContent || "";
        if (text.trim().length > 0) {
          primaryNodes.push(node);
          hasPrimary = true;
        } else if (hasPrimary) {
          primaryNodes.push(node);
        }
        continue;
      }
      if (node.nodeType !== 1) {
        primaryNodes.push(node);
        continue;
      }
      const el = node as Element;
      if (el.tagName === "INPUT" && (el as HTMLInputElement).type === "checkbox") continue;
      if (el.tagName === "UL" || el.tagName === "OL") {
        nestedLists.push(el);
        continue;
      }
      if (el.tagName === "P") {
        if (!hasPrimary) {
          for (const child of Array.from(el.childNodes)) {
            if (child.nodeType === 1 && (child as Element).tagName === "INPUT" && (child as HTMLInputElement).type === "checkbox") {
              continue;
            }
            primaryNodes.push(child);
          }
          hasPrimary = true;
        } else {
          continuationNodes.push(Array.from(el.childNodes));
        }
        continue;
      }
      if (LIST_BLOCK_TAGS.has(el.tagName)) {
        otherBlocks.push(el);
        continue;
      }
      primaryNodes.push(el);
      if (el.tagName === "BR" || el.tagName === "IMG" || (el.textContent || "").trim().length > 0) {
        hasPrimary = true;
      }
    }

    if (!hasPrimary && continuationNodes.length > 0) {
      primaryNodes.push(...(continuationNodes.shift() || []));
    }

    const marker = doc.createElement("span");
    marker.className = "md-li-marker";
    let markerText: string;
    if (isTask) {
      markerText = taskInput && taskInput.checked ? "☑" : "☐";
    } else if (isOrdered) {
      markerText = `${counter}.`;
    } else {
      markerText = depth % 2 === 0 ? "•" : "◦";
    }
    if (isOrdered) counter += 1;
    marker.textContent = markerText;

    const primary = doc.createElement("section");
    primary.className = `md-li${isTask ? " md-li-task" : ""}`;
    if (depth > 0) primary.style.marginLeft = `${depth * 1.5}em`;
    primary.appendChild(marker);
    primaryNodes.forEach((n) => primary.appendChild(n));
    frag.appendChild(primary);

    for (const nodes of continuationNodes) {
      const cont = doc.createElement("section");
      cont.className = "md-li md-li-cont";
      if (depth > 0) cont.style.marginLeft = `${depth * 1.5}em`;
      nodes.forEach((n) => cont.appendChild(n));
      frag.appendChild(cont);
    }

    for (const block of otherBlocks) {
      if (depth > 0) (block as HTMLElement).style.marginLeft = `${depth * 1.5}em`;
      normalizeListsWithin(block, depth + 1, doc);
      frag.appendChild(block);
    }

    for (const nested of nestedLists) {
      frag.appendChild(normalizeListElement(nested, depth + 1, doc));
    }
  }
  return frag;
};

function normalizeListsWithin(container: Element, depth: number, doc: Document): void {
  const children = Array.from(container.childNodes);
  for (const node of children) {
    if (node.nodeType !== 1) continue;
    const el = node as Element;
    if (el.classList.contains("md-toc")) {
      normalizeTocList(el, doc);
      continue;
    }
    if (el.tagName === "UL" || el.tagName === "OL") {
      el.replaceWith(normalizeListElement(el, depth, doc));
      continue;
    }
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE") continue;
    normalizeListsWithin(el, depth, doc);
  }
}

const normalizeListsForExport = (root: Element, doc: Document): void => {
  normalizeListsWithin(root, 0, doc);
};

/* ---------- 图片：figure/figcaption -> 公众号稳定的 section/span 结构 ---------- */
const normalizeImagesForExport = (root: Element, doc: Document): void => {
  const figures = Array.from(root.querySelectorAll("figure"));
  for (const fig of figures) {
    if (!fig.isConnected) continue;
    const img = fig.querySelector("img");
    if (!img) {
      fig.replaceWith(...Array.from(fig.childNodes));
      continue;
    }
    const caption = (fig.querySelector("figcaption")?.textContent || "").trim();
    const parent = fig.parentElement;
    const parentHasOtherContent =
      !!parent &&
      parent.tagName === "P" &&
      Array.from(parent.childNodes).some((n) => {
        if (n === fig) return false;
        if (n.nodeType === 3) return (n.textContent || "").trim().length > 0;
        return n.nodeType === 1;
      });

    if (parentHasOtherContent) {
      // 段落中的行内图片：保留在原位置，用 inline-block 承载
      const span = doc.createElement("span");
      span.className = "md-img-inline";
      span.appendChild(img.cloneNode(true));
      fig.replaceWith(span);
      continue;
    }

    const section = doc.createElement("section");
    section.className = "md-img-block";
    section.appendChild(img.cloneNode(true));
    if (caption) {
      const cap = doc.createElement("span");
      cap.className = "md-img-caption";
      cap.textContent = caption;
      section.appendChild(cap);
    }
    if (
      parent &&
      parent.tagName === "P" &&
      (parent.textContent || "").trim() === "" &&
      parent.children.length === 1 &&
      parent.firstElementChild === fig
    ) {
      parent.replaceWith(section);
    } else {
      fig.replaceWith(section);
    }
  }
  // 清理图片块解析后残留的空段落，避免公众号中出现多余空行
  root.querySelectorAll("p").forEach((p) => {
    if (!(p.textContent || "").trim() && p.children.length === 0) p.remove();
  });
};

const WECHAT_PIKACHU_BG =
  "radial-gradient(circle at 12px 12px, rgba(255, 205, 40, 0.17) 0, rgba(255, 205, 40, 0.17) 2.5px, transparent 2.8px), linear-gradient(135deg, rgba(255, 217, 59, 0.055) 25%, transparent 25%, transparent 50%, rgba(255, 217, 59, 0.055) 50%, rgba(255, 217, 59, 0.055) 75%, transparent 75%)";
const WECHAT_SAINT_BG =
  "radial-gradient(circle at 10px 12px, rgba(255, 215, 106, 0.22) 0, rgba(255, 215, 106, 0.22) 1.6px, transparent 2px), radial-gradient(circle at 34px 30px, rgba(160, 200, 255, 0.18) 0, rgba(160, 200, 255, 0.18) 1.3px, transparent 1.7px), linear-gradient(135deg, rgba(242, 193, 78, 0.035) 25%, transparent 25%, transparent 50%, rgba(242, 193, 78, 0.035) 50%, rgba(242, 193, 78, 0.035) 75%, transparent 75%)";
const WHALE_WATERMARK = "https://cdn.jsdelivr.net/gh/wh1090220084/HaoNice@v2.0.0/src/styles/whale-girl.webp";

/* ---------- LaTeX -> 可读纯文本 ---------- */
const TEX_SYMBOLS: Record<string, string> = {
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  epsilon: "ε",
  varepsilon: "ε",
  zeta: "ζ",
  eta: "η",
  theta: "θ",
  vartheta: "ϑ",
  iota: "ι",
  kappa: "κ",
  lambda: "λ",
  mu: "μ",
  nu: "ν",
  xi: "ξ",
  omicron: "ο",
  pi: "π",
  rho: "ρ",
  sigma: "σ",
  tau: "τ",
  upsilon: "υ",
  phi: "φ",
  varphi: "φ",
  chi: "χ",
  psi: "ψ",
  omega: "ω",
  Gamma: "Γ",
  Delta: "Δ",
  Theta: "Θ",
  Lambda: "Λ",
  Xi: "Ξ",
  Pi: "Π",
  Sigma: "Σ",
  Upsilon: "Υ",
  Phi: "Φ",
  Psi: "Ψ",
  Omega: "Ω",
  times: "×",
  cdot: "·",
  div: "÷",
  pm: "±",
  mp: "∓",
  le: "≤",
  leq: "≤",
  ge: "≥",
  geq: "≥",
  neq: "≠",
  ne: "≠",
  approx: "≈",
  sim: "∼",
  simeq: "≃",
  equiv: "≡",
  propto: "∝",
  infty: "∞",
  partial: "∂",
  nabla: "∇",
  sum: "Σ",
  prod: "Π",
  int: "∫",
  oint: "∮",
  to: "→",
  rightarrow: "→",
  leftarrow: "←",
  Rightarrow: "⇒",
  Leftarrow: "⇐",
  leftrightarrow: "↔",
  in: "∈",
  notin: "∉",
  subset: "⊂",
  subseteq: "⊆",
  supset: "⊇",
  cup: "∪",
  cap: "∩",
  forall: "∀",
  exists: "∃",
  emptyset: "∅",
  ldots: "…",
  cdots: "⋯",
  dots: "…",
  circ: "°",
  degree: "°",
  prime: "′",
  quad: " ",
  qquad: " ",
  log: "log",
  ln: "ln",
  lg: "lg",
  exp: "exp",
  sin: "sin",
  cos: "cos",
  tan: "tan",
  max: "max",
  min: "min",
  arg: "arg",
  lim: "lim",
  det: "det",
  dim: "dim",
  mod: "mod",
  bmod: "mod",
  pmod: "mod",
};

const SCRIPT_UPPER: Record<string, string> = {
  A: "𝒜", B: "ℬ", C: "𝒞", D: "𝒟", E: "ℰ", F: "ℱ", G: "𝒢", H: "ℋ", I: "ℐ", J: "𝒥", K: "𝒦", L: "ℒ", M: "ℳ",
  N: "𝒩", O: "𝒪", P: "𝒫", Q: "𝒬", R: "ℛ", S: "𝒮", T: "𝒯", U: "𝒰", V: "𝒱", W: "𝒲", X: "𝒳", Y: "𝒴", Z: "𝒵",
};

const BB_UPPER: Record<string, string> = {
  A: "𝔸", B: "𝔹", C: "ℂ", D: "𝔻", E: "𝔼", F: "𝔽", G: "𝔾", H: "ℍ", I: "𝕀", J: "𝕁", K: "𝕂", L: "𝕃", M: "𝕄",
  N: "ℕ", O: "𝕆", P: "ℙ", Q: "ℚ", R: "ℝ", S: "𝕊", T: "𝕋", U: "𝕌", V: "𝕍", W: "𝕎", X: "𝕏", Y: "𝕐", Z: "ℤ",
};

const SUP_MAP: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "+": "⁺", "-": "⁻", "−": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", i: "ⁱ",
};

const SUB_MAP: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
  "+": "₊", "-": "₋", "−": "₋", "=": "₌", "(": "₍", ")": "₎",
  a: "ₐ", e: "ₑ", o: "ₒ", x: "ₓ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ",
};

const toSup = (raw: string): string => {
  const t = raw.trim();
  if (!t) return "";
  if (t === "°" || t === "′" || t === "″") return t;
  const chars = Array.from(t);
  if (chars.every((c) => SUP_MAP[c] !== undefined)) return chars.map((c) => SUP_MAP[c]).join("");
  return `^(${t})`;
};

const toSub = (raw: string): string => {
  const t = raw.trim();
  if (!t) return "";
  const chars = Array.from(t);
  if (chars.every((c) => SUB_MAP[c] !== undefined)) return chars.map((c) => SUB_MAP[c]).join("");
  return `_(${t})`;
};

export const texToPlainText = (tex: string): string => {
  let s = (tex || "").trim();
  if (!s) return "";

  s = s.replace(/\\begin\{[^}]+\}/g, " ").replace(/\\end\{[^}]+\}/g, " ");
  s = s.replace(/\\(left|right|big|Big|bigg|Bigg|displaystyle|textstyle|scriptstyle|limits|nolimits)\b/g, "");
  s = s.replace(/\\[,;:!]/g, " ").replace(/\\ /g, " ");
  s = s.replace(/\\q?quad\b/g, " ");

  // 多轮处理嵌套的字体、分数与根号
  for (let pass = 0; pass < 4; pass++) {
    s = s.replace(/\\(?:mathcal|mathscr)\s*\{([^{}]*)\}/g, (_m, inner: string) => {
      const t = inner.trim();
      return /^[A-Z]$/.test(t) ? SCRIPT_UPPER[t] || t : t;
    });
    s = s.replace(/\\mathbb\s*\{([^{}]*)\}/g, (_m, inner: string) => {
      const t = inner.trim();
      return /^[A-Z]$/.test(t) ? BB_UPPER[t] || t : t;
    });
    s = s.replace(
      /\\(?:text|textrm|textbf|textit|mathrm|mathbf|mathit|mathsf|mathtt|operatorname\*?|boldsymbol|bm|mbox|hbox)\s*\{([^{}]*)\}/g,
      (_m, inner: string) => inner
    );
    s = s.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_m, a: string, b: string) => {
      const num = a.trim();
      const den = b.trim();
      const simple = /^[A-Za-z0-9.+\-]+$/.test(num) && /^[A-Za-z0-9.+\-]+$/.test(den);
      return simple ? `${num}/${den} ` : `(${num})/(${den}) `;
    });
    s = s.replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, (_m, n: string, a: string) => `${toSup(n.trim())}√(${a.trim()})`);
    s = s.replace(/\\sqrt\s*\{([^{}]*)\}/g, (_m, a: string) => {
      const t = a.trim();
      return /^[A-Za-z0-9]$/.test(t) ? `√${t}` : `√(${t})`;
    });
  }

  // 上标 / 下标
  s = s.replace(
    /([\^_])\s*(?:\{([^{}]*)\}|(\\[A-Za-z]+)|(.))/g,
    (_m, op: string, group: string | undefined, cmd: string | undefined, single: string | undefined) => {
      let content = (group ?? cmd ?? single ?? "").trim();
      if (cmd) {
        const name = cmd.slice(1);
        content = TEX_SYMBOLS[name] ?? name;
      }
      if (!content) return "";
      return op === "^" ? toSup(content) : toSub(content);
    }
  );

  // 命令与转义字符
  s = s.replace(/\\([A-Za-z]+)/g, (_m, name: string) => TEX_SYMBOLS[name] ?? name);
  s = s.replace(/\\([%_&#{}$])/g, "$1");
  s = s.replace(/\\/g, " ");
  s = s.replace(/[{}]/g, "");
  s = s.replace(/&/g, " ");
  s = s.replace(/~/g, " ");
  s = s.replace(/\s+/g, " ").trim();
  return s;
};

const texSourceOf = (el: Element): string => {
  const ann =
    el.querySelector('annotation[encoding="application/x-tex"]') ||
    el.querySelector(".katex-mathml annotation") ||
    el.querySelector("annotation");
  return (ann?.textContent || "").trim();
};

const mathTextFallback = (el: Element): string =>
  (el.querySelector(".katex-html")?.textContent || el.textContent || "").replace(/\s+/g, " ").trim();

const normalizeMathForExport = (root: Element, doc: Document): void => {
  root.querySelectorAll(".katex-display").forEach((display) => {
    const tex = texSourceOf(display);
    const block = doc.createElement("section");
    block.className = "md-math-block";
    block.textContent = texToPlainText(tex) || mathTextFallback(display);
    const parentP = display.closest("p.katex-block");
    if (parentP && parentP.parentElement && root.contains(parentP)) parentP.replaceWith(block);
    else display.replaceWith(block);
  });
  root.querySelectorAll(".katex").forEach((katex) => {
    if (!katex.isConnected) return;
    const tex = texSourceOf(katex);
    const span = doc.createElement("span");
    span.className = "md-math-inline";
    span.textContent = texToPlainText(tex) || mathTextFallback(katex);
    katex.replaceWith(span);
  });
};

export interface InlineExportInput {
  background?: Background;
  html: string;
  themeId: string;
  codeTheme: string;
  customCss?: string;
  fontSize: number;
  lineHeight: number;
  /** 公众号复制模式：列表结构化 + 公式降级为可读文本 + 图片 section 化 */
  wechatSafe?: boolean;
  mathImages?: boolean;
  /** 皮卡丘背景图的公网地址（可选，公众号复制时使用） */
  pikachuBgUrl?: string;
  whaleBgUrl?: string;
  seiyaBgUrl?: string;
  judyBgUrl?: string;
  shiryuBgUrl?: string;
}

export interface InlineExportResult {
  html: string;
  plainText: string;
  hasLocalImages: boolean;
}

/**
 * 在隐藏 iframe 中渲染主题样式，读取 getComputedStyle 并内联化。
 * 这样复制到公众号编辑器后，即使 <style> 被移除也能保留排版。
 */
async function renderEquations(root: HTMLElement) {
  const nodes = root.querySelectorAll<HTMLElement>(".katex-display, .katex:not(.katex-display .katex)");
  if (!nodes.length) return;
  const {toPng, getFontEmbedCSS} = await import("html-to-image");
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-20000px;top:0;width:max-content;pointer-events:none";
  document.body.append(host);
  try {
    const fontEmbedCSS = await getFontEmbedCSS(host);
    for (const node of nodes) {
      const block = node.matches(".katex-display");
      const style = node.ownerDocument.defaultView!.getComputedStyle(node);
      const box = document.createElement("div");
      box.style.cssText = "display:inline-block;width:max-content;padding:3px;background:white;color:#202632";
      box.style.fontSize = style.fontSize;
      const clone = node.cloneNode(true) as HTMLElement;
      clone.style.margin = "0";
      box.append(clone);
      host.replaceChildren(box);
      await document.fonts.ready;
      const width = box.offsetWidth;
      if (!width || width > 4000 || box.offsetHeight > 2000) continue;
      const img = node.ownerDocument.createElement("img");
      img.src = await toPng(box, {pixelRatio: 3, fontEmbedCSS});
      img.alt = texSourceOf(node) || mathTextFallback(node);
      img.style.cssText = "width:" + width + "px;max-width:100%;height:auto;vertical-align:middle;" +
        (block ? "display:block;margin:12px auto" : "display:inline-block;margin:0");
      node.replaceWith(img);
    }
  } catch (err) {
    console.warn("Formula PNG conversion failed, using text", err);
  } finally {
    host.remove();
  }
}

export const buildInlineExport = async (input: InlineExportInput): Promise<InlineExportResult> => {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.setAttribute("tabindex", "-1");
  iframe.style.cssText =
    "position:fixed;left:-10000px;top:0;width:480px;height:900px;border:0;visibility:hidden;pointer-events:none;opacity:0;";
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument;
    if (!doc) throw new Error("无法创建导出上下文");
    const baseCss = collectStyleText();
    const customCss = sanitizeStyleTag(input.customCss || "");
    const docHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${sanitizeStyleTag(
      baseCss
    )}</style><style id="mn-custom-css">${customCss}</style></head><body style="margin:0;padding:0;background:#ffffff;"><div id="mn-export-root" class="nice-content" data-theme="${escapeHtml(
      input.themeId
    )}" data-code-theme="${escapeHtml(
      input.codeTheme
    )}" style="--nice-font-size:${input.fontSize}px;--nice-line-height:${input.lineHeight};">${input.html}</div></body></html>`;
    doc.open();
    doc.write(docHtml);
    doc.close();

    // 等待样式与布局就绪
    await new Promise<void>((resolve) => window.setTimeout(resolve, 50));

    const root = doc.getElementById("mn-export-root") as HTMLElement | null;
    if (!root) throw new Error("导出上下文缺少根节点");

    // 清理交互元素
    root.querySelectorAll(".code-copy").forEach((n) => n.remove());
    // 列表转换为公众号稳定的 section 结构（避免 li 内的 p / 嵌套列表被拆散）
    normalizeListsForExport(root, doc);
    // 图片 figure/figcaption 转为公众号稳定的 section + img（避免图片位置错乱）
    normalizeImagesForExport(root, doc);
    // 公众号复制时，公式降级为可读文本（KaTeX 的定位 span 会被公众号过滤）
    if (input.wechatSafe) {
      if (input.mathImages) await renderEquations(root);
      normalizeMathForExport(root, doc);
    }
    const background = backgroundStyle(input.themeId,input.background);
    const hidden = background.backgroundImage === "none";
    if (!input.wechatSafe || hidden) Object.assign(root.style,background);
    // 微信会过滤内嵌图片。优先使用用户指定的素材，否则保留主题配色。
    const backgrounds = new Map([
      ["pikachu", {url: input.pikachuBgUrl, tint: "#fffdf5bd", width: "min(92%, 480px)",
        pattern: WECHAT_PIKACHU_BG, size: "48px 48px, 28px 28px"}],
      ["saint-seiya", {url: input.seiyaBgUrl, tint: "#060e2bc4", width: "100%",
        pattern: WECHAT_SAINT_BG, size: "44px 44px, 64px 64px, 32px 32px"}],
      ["dragon-shiryu", {url: input.shiryuBgUrl, tint: "#f4fcf8d6", width: "100%",
        pattern: "radial-gradient(circle, #c4e6da 1px, transparent 1.5px)", size: "26px 26px"}],
      ["judy-hopps", {url: input.judyBgUrl, tint: "#f2f8ffca", width: "min(92%, 350px)",
        pattern: "radial-gradient(circle, #d5e6f8 1px, transparent 1.5px)", size: "24px 24px"}],
    ]);
    const bg = backgrounds.get(input.themeId);
    if (input.wechatSafe && !hidden && bg && !input.customCss?.includes("/* HN studio ")) {
      const remote = typeof bg.url === "string" ? bg.url.trim() : "";
      if (/^https:\/\/[^\s"'\\<>]+$/i.test(remote) && URL.canParse(remote)) {
        root.style.backgroundImage = 'linear-gradient(' + bg.tint + ', ' + bg.tint + '), url("' + new URL(remote).href + '")';
        root.style.backgroundSize = "100% 100%, " + bg.width + " auto";
        root.style.backgroundRepeat = "no-repeat, repeat-y";
      } else {
        if (input.themeId === "judy-hopps") root.style.backgroundColor = "#f5faff";
        root.style.backgroundImage = bg.pattern;
        root.style.backgroundSize = bg.size;
        root.style.backgroundRepeat = "repeat";
      }
    }
    // 在样式内联后替换内嵌水印。自定义背景和独立导出保持原样。
    const whale = input.wechatSafe && !hidden && input.themeId === "whale-girl" &&
      !input.customCss?.includes("/* HN studio ");
    // 微信过滤内嵌背景，保留设计器设置的纯色底。
    if (input.wechatSafe && input.customCss?.includes("/* HN studio ") &&
        /url\(["']?data:image/i.test(doc.defaultView!.getComputedStyle(root).backgroundImage)) {
      root.style.setProperty("background-image", "none", "important");
    }
    // KaTeX 的 MathML 部分仅用于无障碍，保留会造成重复文本
    root.querySelectorAll(".katex-mathml").forEach((n) => n.remove());

    const primary = window.getComputedStyle(root).getPropertyValue("--nice-primary").trim() || "#ef6f60";
    root.querySelectorAll('input[type="checkbox"]').forEach((input) => {
      const span = doc.createElement("span");
      span.textContent = (input as HTMLInputElement).checked ? "☑" : "☐";
      span.style.display = "inline-block";
      span.style.color = primary;
      span.style.fontSize = "15px";
      span.style.lineHeight = "1.35";
      span.style.marginRight = "7px";
      span.style.flexShrink = "0";
      span.style.verticalAlign = "-1px";
      input.replaceWith(span);
    });

    const elements: Element[] = [root, ...Array.from(root.querySelectorAll("*"))];
    const styles = elements.map((el) => buildInlineStyle(el, el === root));
    elements.forEach((el, i) => {
      (el as HTMLElement).style.cssText = styles[i];
    });

    elements.forEach((el) => stripAttributes(el));
    if (input.wechatSafe) {
      root.querySelectorAll<HTMLElement>("th,td").forEach(cell => {
        cell.style.whiteSpace = "normal";
        cell.style.overflowWrap = "anywhere";
        cell.style.wordBreak = "break-word";
      });
      root.querySelectorAll("table").forEach(table => table.style.tableLayout = "fixed");
    }

    const plainText = (root.innerText || root.textContent || "")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    let html = root.outerHTML;
    if (whale) {
      const remote = typeof input.whaleBgUrl === "string" ? input.whaleBgUrl.trim() : "";
      const url = /^https:\/\/[^\s"'\\<>]+$/i.test(remote) && URL.canParse(remote)
        ? new URL(remote).href : WHALE_WATERMARK;
      const section = doc.createElement("section");
      section.style.cssText = root.style.cssText;
      section.style.backgroundImage = 'url("' + url + '")';
      section.style.backgroundSize = "300px auto";
      section.style.backgroundRepeat = "repeat-y";
      section.style.backgroundPosition = "center top";
      section.style.display = "block";
      section.append(...Array.from(root.childNodes));
      html = section.outerHTML;
    }
    const hasLocalImages = Array.from(root.querySelectorAll("img")).some(img =>
      !/^https?:\/\//i.test(img.getAttribute("src") || ""));
    return {html, plainText, hasLocalImages};
  } finally {
    iframe.remove();
  }
};

/* =========================================================
   独立 HTML / 打印 / 长图
   ========================================================= */
export const buildStandaloneHtml = (inlineHtml: string, title: string): string => {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  html, body { margin: 0; padding: 0; background: #f2f3f5; }
  body { padding: 32px 16px; -webkit-font-smoothing: antialiased; }
  .mn-article { max-width: 677px; margin: 0 auto; overflow: hidden; border-radius: 10px; box-shadow: 0 10px 36px rgba(20, 24, 40, 0.1); }
  .mn-article > .nice-content { width: auto !important; }
  @media (max-width: 720px) { body { padding: 0; } .mn-article { border-radius: 0; box-shadow: none; } }
  @media print { html, body { background: #fff; } body { padding: 0; } .mn-article { max-width: none; border-radius: 0; box-shadow: none; } }
</style>
</head>
<body>
<div class="mn-article">${inlineHtml}</div>
</body>
</html>`;
};

export type CopyMethod = "clipboard" | "execCommand" | "failed";

export const copyRichHtml = async (
  html: string,
  plainText: string
): Promise<{ok: boolean; method: CopyMethod}> => {
  try {
    if (
      navigator.clipboard &&
      typeof navigator.clipboard.write === "function" &&
      typeof ClipboardItem !== "undefined"
    ) {
      const item = new ClipboardItem({
        "text/html": new Blob([html], {type: "text/html"}),
        "text/plain": new Blob([plainText], {type: "text/plain"}),
      });
      await navigator.clipboard.write([item]);
      return {ok: true, method: "clipboard"};
    }
  } catch (err) {
    console.warn("[浩Nice] Clipboard API 写入失败，尝试降级方案", err);
  }

  try {
    const holder = document.createElement("div");
    holder.contentEditable = "true";
    holder.style.cssText =
      "position:fixed;left:-99999px;top:0;width:480px;opacity:0;pointer-events:none;user-select:text;";
    holder.innerHTML = html;
    document.body.appendChild(holder);
    const range = document.createRange();
    range.selectNodeContents(holder);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    const ok = document.execCommand("copy");
    sel?.removeAllRanges();
    holder.remove();
    return {ok, method: ok ? "execCommand" : "failed"};
  } catch (err) {
    console.error("[浩Nice] 复制失败", err);
    return {ok: false, method: "failed"};
  }
};

export const printHtml = (inlineHtml: string, title: string): void => {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;";
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  if (!doc) {
    iframe.remove();
    throw new Error("无法创建打印上下文");
  }
  const html = buildStandaloneHtml(inlineHtml, title).replace(
    "</style>",
    "@page { size: A4; margin: 14mm 12mm; } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }</style>"
  );
  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    window.setTimeout(() => iframe.remove(), 1500);
  };
  const doPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (err) {
      console.error("[浩Nice] 打印失败", err);
    }
    cleanup();
  };

  const images = Array.from(doc.images || []);
  const pending = images.filter((img) => !img.complete);
  if (pending.length === 0) {
    window.setTimeout(doPrint, 220);
    return;
  }
  let done = 0;
  const check = () => {
    done += 1;
    if (done >= pending.length) doPrint();
  };
  pending.forEach((img) => {
    img.addEventListener("load", check, {once: true});
    img.addEventListener("error", check, {once: true});
  });
  window.setTimeout(() => {
    if (doc.body && iframe.isConnected) doPrint();
  }, 1800);
};

export const exportElementAsPng = async (
  element: HTMLElement,
  filename: string,
  backgroundColor: string,
  clipboard = false
): Promise<void> => {
  const {toPng} = await import("html-to-image");
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }
  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: Math.min(2, Math.max(1.5, window.devicePixelRatio || 1)),
    backgroundColor,
    style: {margin: "0"},
  });
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  if (clipboard) {
    if (blob.type !== "image/png" || !blob.size) throw Error("Invalid PNG");
    await navigator.clipboard.write([new ClipboardItem({"image/png": blob})]);
  } else downloadBlob(blob, filename);
};

/* =========================================================
   文件导出封装
   ========================================================= */
export const exportMarkdownFile = (content: string, title: string): void => {
  downloadText(content, `${safeFileName(title)}.md`, "text/markdown;charset=utf-8");
};

export const exportHtmlFile = (inlineHtml: string, title: string): void => {
  downloadText(buildStandaloneHtml(inlineHtml, title), `${safeFileName(title)}.html`, "text/html;charset=utf-8");
};
