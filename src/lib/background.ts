import type {CSSProperties} from "react";
import {validBackground} from "./design";
import shiryu from "../styles/shiryu.png?inline";
import shiryuEnd from "../styles/shiryu-end.png?inline";
import seiya from "../styles/seiya.webp?inline";
import seiyaEnd from "../styles/seiya-end.webp?inline";
import judy from "../styles/judy.png?inline";
import judyEnd from "../styles/judy-end.png?inline";
import whale from "../styles/whale-girl.webp?inline";
import whaleEnd from "../styles/whale-end.svg?inline";
import pika from "../styles/pikachu.svg?inline";
import pikaEnd from "../styles/pikachu-end.svg?inline";

export type Picture = {src:string; ratio:number};
export type Background = {
  mode:"pair"|"single"|"tile"|"off";
  align:"left"|"center"|"right";
  transparency:number;
  size:number;
  fade:number;
  first?:Picture;
  last?:Picture;
};
type Art = {first:Picture; last:Picture; transparency:number; size:number; motif:string};
const pic = (src:string,ratio:number):Picture => ({src,ratio});
const art = new Map<string,Art>([
  ["dragon-shiryu",{first:pic(shiryu,1023/735),last:pic(shiryuEnd,733/474),transparency:84,size:100,
    motif:'<path d="M32 80l27-31 32 7 12 24-25 9-14-13M91 56l35-32"/><circle cx="59" cy="49" r="3"/><circle cx="103" cy="80" r="3"/>'}],
  ["saint-seiya",{first:pic(seiya,1076/800),last:pic(seiyaEnd,600/450),transparency:77,size:100,
    motif:'<path d="M56 94l95-65M333 182l38-27M68 205v16m-8-8h16M317 61v16m-8-8h16"/>'}],
  ["judy-hopps",{first:pic(judy,600/401),last:pic(judyEnd,300/240),transparency:79,size:80,
    motif:'<path d="M0 228h38v-38h17v-27h5v27h14v38h20v-54h26v54h12v-16h23v16h265"/>'}],
  ["pikachu",{first:pic(pika,1),last:pic(pikaEnd,1),transparency:75,size:93,
    motif:'<path d="M327 60l-16 29h12l-5 18 21-28h-13zM77 164v16m-8-8h16"/>'}],
  ["whale-girl",{first:pic(whale,1220/600),last:pic(whaleEnd,1),transparency:85,size:76,
    motif:'<circle cx="45" cy="63" r="12"/><circle cx="62" cy="38" r="5"/><path d="M251 186q17-13 34 0t34 0t34 0t34 0"/>'}],
]);
export function previewPhoto(id:string, draft:Background, key:"first"|"last") {
  return draft[key]?.src ?? art.get(id)?.[key].src;
}
export const hasArtwork = (id:string) => art.has(id);
function clamp(v:unknown, low:number, high:number, fallback:number) {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(low,Math.min(high,Math.round(v))) : fallback;
}
function photo(v?:Picture) {
  return typeof v?.src === "string" && v.src.length <= 1500000 && v.src.startsWith("data:image/")
    && validBackground(v.src) && Number.isFinite(v.ratio) && v.ratio > 0 && v.ratio < 100 ? v : undefined;
}
export function backgroundOptions(id:string, saved?:Background):Background {
  const item = art.get(id);
  const mode = saved?.mode;
  return {
    mode:mode === "pair" || mode === "tile" || mode === "single" || mode === "off" ? mode : item ? "pair" : "off",
    size:clamp(saved?.size,50,150,item?.size ?? 90),
    transparency:clamp(saved?.transparency,0,100,item?.transparency ?? 82),
    fade:clamp(saved?.fade,0,50,24),
    align:saved?.align === "left" || saved?.align === "right" ? saved.align : "center",
    first:photo(saved?.first),last:photo(saved?.last)
  };
}

// Each half has its own viewport. Short notes shrink the artwork instead of overlapping it.
function svg(source:string) {
  return 'url("data:image/svg+xml;base64,' + btoa(source) + '")';
}
function layer(image:Picture, opt:Background, edge:"Min"|"Mid"|"Max") {
  const x = opt.align === "left" ? "Min" : opt.align === "right" ? "Max" : "Mid";
  const href = image.src.replace(/&/g,"&amp;").replace(/"/g,"&quot;");
  const f = opt.fade;
  const ramp = (f:number) => f ? '<stop stop-color="black"/><stop offset="'+f+'%" stop-color="white"/><stop offset="'+(100-f)+'%" stop-color="white"/><stop offset="100%" stop-color="black"/>' : '<stop stop-color="white"/>';
  const h = Math.max(1,Math.round(480*image.ratio));
  const dims = 'width="480" height="'+h+'"';
  const alpha = 1-opt.transparency/100;
  // Restore the pre-faded alpha in the original whale watermark before user opacity.
  const filter = image.src === whale ? ' filter="url(#restore)"' : '';
  return svg('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 480 '+h+'" preserveAspectRatio="x'+x+'Y'+edge+' meet">'+
    '<defs><linearGradient id="fade" x2="0" y2="1">'+ramp(f)+'</linearGradient>'+
    '<linearGradient id="edge">'+ramp(Math.min(16,f/2))+'</linearGradient>'+
    '<mask id="m"><rect '+dims+' fill="url(#fade)"/></mask>'+
    '<mask id="side"><rect '+dims+' fill="url(#edge)"/></mask>'+
    '<filter id="restore"><feComponentTransfer><feFuncA type="linear" slope="6.67"/></feComponentTransfer></filter></defs>'+
    '<g mask="url(#side)" opacity="'+alpha+'"><image mask="url(#m)" '+dims+filter+' xlink:href="'+href+'"/></g></svg>');
}

// Reuse large data URLs across editor keystrokes and gallery renders.
const cache = new Map<string,{options?:Background;result:CSSProperties}>();
export function backgroundStyle(id:string, saved?:Background):CSSProperties {
  if (!art.has(id) && !saved) return {};
  const recent = cache.get(id);
  if (recent && recent.options === saved) return recent.result;
  const result = render(id,backgroundOptions(id,saved));
  cache.set(id,{options:saved,result});
  return result;
}
function render(id:string, opt:Background):CSSProperties {
  const builtin = art.get(id);
  const first = opt.first || builtin?.first || opt.last;
  const last = opt.last || builtin?.last || first;
  if (!first || !last || opt.mode === "off" || opt.transparency === 100) return {backgroundImage:"none"};
  const pair = opt.mode === "pair";
  const tile = opt.mode === "tile";
  const width = opt.size+"%";
  const pictures = [layer(first,opt,pair ? "Min" : "Mid")];
  const sizes = [width+(tile ? " auto" : pair ? " 50%" : " 100%")];
  const positions = [opt.align+(pair || tile ? " top" : " center")];
  const repeats = [tile ? "repeat-y" : "no-repeat"];
  if (pair) {
    pictures.push(layer(last,opt,"Max"));
    sizes.push(width+" 50%");
    positions.push(opt.align+" bottom");
    repeats.push("no-repeat");
    if (builtin) {
      const ink = id === "saint-seiya" || id === "pikachu" ? "#e9ae35" : "#337e97";
      pictures.push(svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 280" fill="none" stroke="'+ink+'" stroke-width="1.5" opacity="'+Math.min(.15,(100-opt.transparency)/200)+'">'+builtin.motif+'</svg>'));
      sizes.push("100% auto"); positions.push("center top"); repeats.push("repeat-y");
    }
  }
  return {backgroundImage:pictures.join(","),backgroundPosition:positions.join(","),backgroundRepeat:repeats.join(","),backgroundSize:sizes.join(",")};
}
