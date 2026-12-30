import React, {useState} from "react";
import {Image, RotateCcw} from "lucide-react";
import {Modal} from "./Modal";
import {backgroundOptions, backgroundStyle, hasArtwork, previewPhoto, type Background} from "../lib/background";
import {localBackground} from "../lib/design";
import type {Doc, Settings} from "../lib/types";

interface Props {
  doc:Doc;
  settings:Settings;
  save:(patch:Partial<Settings>)=>void;
  close:()=>void;
}

export function BackgroundModal({doc, settings, save, close}:Props) {
  const id = doc.themeId;
  const t = (zh:string,en:string) => settings.language === "en" ? en : zh;
  const [draft,setDraft] = useState(()=>backgroundOptions(id,settings.backgrounds?.[id]));
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const change = (patch:Partial<Background>)=>setDraft(prev=>({...prev,...patch}));
  async function upload(key:"first"|"last", file:File) {
    setBusy(true);
    setError("");
    try {
      const src = await localBackground(file);
      const img = document.createElement("img");
      img.src = src;
      await img.decode();
      const ratio = img.naturalHeight/img.naturalWidth;
      if (ratio >= 100) throw Error("ratio");
      change({[key]:{src,ratio},mode:key === "last" ? "pair" : draft.mode === "off" ? "single" : draft.mode});
    } catch {
      setError(t("无法读取图片，请选用 12 MB 以内的 PNG、JPEG 或 WebP 图片，过大的图片请先压缩。","Use a PNG, JPEG or WebP up to 12 MB. Try a smaller file."));
    } finally {setBusy(false);}
  }
  function range(key:"size"|"fade"|"transparency", label:string, min:number, max:number) {
    return <label className="bg-range">{label}<output>{draft[key]}%</output>
      <input type="range" min={min} max={max} name={key} value={draft[key]}
        onChange={e=>change({[key]:Number(e.target.value)})}/>
    </label>;
  }
  const modes = [
    ["pair",t("首尾双图","Bookends")],["single",t("单图","Single")],
    ["tile",t("渐隐平铺","Fade & repeat")],["off",t("关闭背景","Off")]
  ] as const;
  const deferred = React.useDeferredValue(draft);
  const style = React.useMemo(()=>backgroundStyle(id,deferred),[id,deferred]);
  const blocked = doc.customCss?.includes("/* HN studio ");
  return <Modal title={<span className="modal-title-row"><Image size={18}/>{t("背景设置","Background")}</span>}
    subtitle={t("应用到使用当前主题的所有文章。图片保存在本机。","Applies to all articles using this theme. Images stay on this device.")}
    onClose={close} width={790} className="bg-modal"
    footer={<div className="modal-foot-row">
      <button className="ghost-btn" disabled={busy} onClick={()=>{setDraft(backgroundOptions(id));setError("");}}>
        <RotateCcw size={14}/>{t("恢复主题默认","Restore defaults")}</button>
      <button className="primary-btn bg-apply" disabled={busy} onClick={()=>{
        const next = {...settings.backgrounds};
        if (JSON.stringify(draft) === JSON.stringify(backgroundOptions(id))) delete next[id];
        else next[id] = draft;
        save({backgrounds:next});close();
      }}>{t("应用背景","Apply background")}</button>
    </div>}>
    <div className="bg-layout">
      <div className="bg-proof nice-content" data-theme={id} style={style}>
        <b>{t("文章开头","Opening")}</b>
        <span>{t("正文预览","Body text")}</span>
        <b>{t("文章结尾","Closing")}</b>
      </div>
      <div className="bg-controls">
        <div className="bg-choices">{modes.map(([mode,label])=>
          <button key={mode} data-mode={mode} aria-pressed={draft.mode===mode} onClick={()=>change({mode})}>{label}</button>)}</div>
        {range("transparency",t("背景透明度","Transparency"),0,100)}
        {range("size",t("图片大小","Size"),50,150)}
        {range("fade",t("渐隐范围","Edge fade"),0,50)}
        <div className="bg-choices">{(["left","center","right"] as const).map((align,i)=>
          <button key={align} data-align={align} aria-pressed={draft.align===align} onClick={()=>change({align})}>
            {[t("左侧","Left"),t("居中","Center"),t("右侧","Right")][i]}</button>)}</div>
        {(["first","last"] as const).map(key=><div className="bg-upload" key={key}>
          {previewPhoto(id,draft,key) && <img src={previewPhoto(id,draft,key)} alt=""/>}
          <label><span>{key==="first"?t("主图","Main image"):t("尾图","End image")}</span>
            <strong>{draft[key] ? t("更换图片","Replace") : t("选择图片","Choose image")}</strong>
            <input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" data-slot={key}
              onChange={e=>{const file=e.target.files?.[0]; e.target.value=""; if(file)void upload(key,file);}}/>
          </label>
          {draft[key] && <button className="ghost-btn" onClick={()=>change({[key]:undefined})}>{t("移除","Remove")}</button>}
        </div>)}
        {error && <div role="alert">{error}</div>}
        <small>{blocked ? t("本篇的设计器背景优先。清除设计器样式后可显示主题背景。","Studio overrides this theme. Clear the article design to see it.") :
          !hasArtwork(id) && !draft.first && !draft.last ? t("此主题没有内置人物，请先选择本地图片。","Choose a local image for this theme.") :
          t("短文会自动缩小首尾图。公众号如需保留完整效果，请使用「文件 → 复制带背景长图」。","Short articles fit both images automatically. Use File → Copy image with background for WeChat.")}</small>
      </div>
    </div>
  </Modal>;
}
