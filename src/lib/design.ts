export const baseDesign = {
  ink: "#305e89", text: "#303949", paper: "#ffffff", accent: "#d97746",
  radius: 8, fade: 85, scale: 80, gap: 16, align: "left", repeat: "repeat-y", bg: ""
};
export type Design = typeof baseDesign;
export const validBackground = (url: string) => !url ||
  /^data:image\/(?:png|webp|jpeg);base64,[\w+/]+=*$/i.test(url) ||
  (/^https:\/\/[^\s"'\\<>]+$/i.test(url) && URL.canParse(url) && !new URL(url).username && !new URL(url).password);

export function parseDesign(value: unknown): Design {
  if (!value || typeof value !== "object") throw Error("design");
  const d = {...baseDesign};
  for (const k of Object.keys(d) as (keyof Design)[]) {
    const v = (value as Record<string,unknown>)[k];
    if (typeof v !== typeof d[k]) throw Error(k);
    if (typeof v === "number") {
      const top = {radius:32, fade:100, scale:100, gap:40}[k as "radius"|"fade"|"scale"|"gap"];
      if (!Number.isInteger(v) || v < (k === "scale" ? 20 : 0) || v > top) throw Error(k);
    } else if (typeof v !== "string" || !(k === "bg" ? v.length <= 1500000 && validBackground(v) :
      k === "repeat" ? ["repeat-y","repeat","no-repeat"].includes(v) :
      k === "align" ? ["left","center"].includes(v) : /^#[a-f0-9]{6}$/i.test(v))) throw Error(k);
    Object.assign(d, {[k]:v});
  }
  return d;
}

export const block = /\/\* HN studio ([^*]+) \*\/([\s\S]*?)\/\* end studio \*\//;
export function readDesign(css: string): Design | null {
  const match = css.match(block);
  if (!match) return null;
  try {
    const bg = match[2].match(/url\("([^"]+)"\)/)?.[1] || "";
    return parseDesign({...JSON.parse(match[1]),bg});
  } catch { return null; }
}

export function designCss(d: Design) {
  const {bg,...options} = d;
  const veil = d.paper + Math.round(d.fade*255/100).toString(16).padStart(2,"0");
  const pattern = bg ? 'linear-gradient('+veil+','+veil+'),url("'+bg+'") center top / '+d.scale+'% auto '+d.repeat : "none";
  return [
    "/* HN studio "+JSON.stringify(options)+" */",
    ".nice-content { background:"+pattern+" !important; background-color:"+d.paper+" !important; color:"+d.text+" !important; }",
    ".nice-content :is(h1,h2,h3) { color:"+d.ink+" !important; text-align:"+d.align+" !important; }",
    ".nice-content :is(p,li) { color:"+d.text+" !important; }",
    ".nice-content p { margin-bottom:"+d.gap+"px !important; }",
    ".nice-content :is(a,strong) { color:"+d.accent+" !important; }",
    ".nice-content blockquote { border-left:4px solid "+d.accent+" !important; }",
    ".nice-content img { border-radius:"+d.radius+"px !important; }",
    "/* end studio */"
  ].join("\n");
}

export async function localBackground(file: File) {
  if (file.size > 12*1024*1024 || !/^image\/(png|jpeg|webp)$/.test(file.type)) throw Error("image");
  const image = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1280/Math.max(image.width,image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width*ratio));
    canvas.height = Math.max(1, Math.round(image.height*ratio));
    canvas.getContext("2d")!.drawImage(image,0,0,canvas.width,canvas.height);
    const data = canvas.toDataURL("image/webp",0.82);
    if (data.length > 1500000 || !validBackground(data)) throw Error("size");
    return data;
  } finally { image.close(); }
}
