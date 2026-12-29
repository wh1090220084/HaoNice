import "../styles/studio.css";
import React, {useState} from "react";
import {baseDesign, designCss, localBackground, parseDesign, validBackground, type Design} from "../lib/design";
import {downloadText,safeFileName} from "../lib/utils";
import type {Settings} from "../lib/types";

export function DesignStudio({current,apply,settings,update}:{
  current: Design|null; apply:(value:Design|null)=>void;
  settings:Settings; update:(patch:Partial<Settings>)=>void;
}) {
  const t = (cn:string,en:string) => settings.language === "en" ? en : cn;
  const [d,set] = useState(current || baseDesign);
  const [name,setName] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,say] = useState("");
  const presets = Array.isArray(settings.designPresets) ? settings.designPresets : [];
  const change = (patch:Partial<Design>) => { set({...d,...patch}); say(""); };
  const valid = validBackground(d.bg) && d.bg.length <= 1500000;
  const preview = designCss({...d,bg:valid?d.bg:""});
  const load = (input:unknown) => {
    try {set(parseDesign(input)); say(t("已载入预览，点击应用保存到文章","Preview loaded. Apply to save."));}
    catch {say(t("预设格式无效","Invalid preset"));}
  };
  async function open(file:File, json:boolean) {
    setBusy(true);
    try {
      if (json) {
        if (file.size > 1600000) throw Error();
        load(JSON.parse(await file.text()));
      } else change({bg:await localBackground(file)});
    } catch {say(json?t("无法读取预设","Cannot read preset"):t("请选择较小的 PNG、JPG 或 WebP 图片（最大 12 MB）","Choose a smaller PNG, JPG or WebP (12 MB max)"));}
    finally {setBusy(false);}
  }
  const chooser = (json:boolean) => <label className="ghost-btn small">
    {json?t("导入 JSON","Import JSON"):t("选择本地图片","Local image")}
    <input hidden type="file" accept={json?".json":"image/png,image/jpeg,image/webp"} onChange={e=>{
      const f=e.target.files?.[0]; e.target.value=""; if(f) void open(f,json);
    }}/>
  </label>;
  return <div className="studio">
    <div className="style-section-title">{t("主题设计器","Theme designer")}</div>
    <div className="studio-grid">
      <div>
        <div className="studio-row">
          {(["ink","text","accent","paper"] as const).map((key,i)=><label key={key}>
            <input type="color" value={d[key]} onChange={e=>change({[key]:e.target.value})}/>
            {t(["标题","正文","强调","底色"][i],["Title","Text","Accent","Paper"][i])}
          </label>)}
        </div>
        {(["gap","radius","fade","scale"] as const).map((key,i)=><label className="studio-range" key={key}>
          {t(["段落间距","图片圆角","底色蒙层","背景宽度"][i],["Spacing","Corners","Overlay","Width"][i])}
          <input type="range" min={i===3?20:0} max={[40,32,100,100][i]} value={d[key]} onChange={e=>change({[key]:+e.target.value})}/>
          <span>{d[key]}{i<2?"px":"%"}</span>
        </label>)}
        <div className="studio-row">
          <select aria-label={t("标题对齐","Alignment")} value={d.align} onChange={e=>change({align:e.target.value})}>
            <option value="left">{t("标题居左","Left")}</option><option value="center">{t("标题居中","Center")}</option>
          </select>
          <select aria-label={t("背景布局","Background layout")} value={d.repeat} onChange={e=>change({repeat:e.target.value})}>
            <option value="repeat-y">{t("纵向重复","Vertical")}</option><option value="repeat">{t("平铺","Tile")}</option><option value="no-repeat">{t("单张","Single")}</option>
          </select>
        </div>
        <div className="studio-row">{chooser(false)}
          <button className="ghost-btn small" onClick={()=>change({bg:""})}>{t("移除图片","Clear image")}</button>
        </div>
        <input type="url" value={d.bg.startsWith("data:")?"":d.bg}
          placeholder={d.bg.startsWith("data:")?t("已嵌入本地图片","Embedded image"):"https://…"}
          onChange={e=>change({bg:e.target.value.trim()})}/>
      </div>
      <div>
        <iframe sandbox="" title="Design preview" referrerPolicy="no-referrer" srcDoc={'<style>body{margin:0;font:15px/1.7 sans-serif}.nice-content{padding:20px;min-height:260px}h2{margin:0}blockquote{padding-left:12px;margin:14px 0}'+preview+'</style><div class="nice-content"><h2>'+t("山海之间","Sea and sky")+'</h2><p>'+t("晨光穿过薄雾，照亮了","Morning light shines on ")+'<strong>'+t("海岸线","the coast")+'</strong>'+t("。",".")+'</p><blockquote>'+t("把今天的发现写下来。","Write down today’s discoveries.")+'</blockquote><img width="100%" alt="" src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 300 70\'%3E%3Crect width=\'300\' height=\'70\' fill=\'%23c3e4ef\'/%3E%3Ccircle cx=\'220\' cy=\'28\' r=\'17\' fill=\'%23fff4cd\'/%3E%3Cpath d=\'M0 62L85 15L180 65L250 37L300 53V70H0Z\' fill=\'%23477683\'/%3E%3C/svg%3E"></div>'}/>
        <div className="style-option-desc">{t("示例预览。应用后覆盖当前主题底色和背景。本地图片仅用于本地预览和导出，公众号复制时移除。","Sample only. Applying replaces the theme background. Embedded backgrounds are omitted from WeChat.")}</div>
      </div>
    </div>
    <div className="studio-row">
      <button className="primary-btn" disabled={busy||!valid} onClick={()=>{apply(d);say(t("已应用到当前文章","Applied to article"));}}>{t("应用到文章","Apply to article")}</button>
      <button className="ghost-btn small" onClick={()=>{apply(null);set(baseDesign);say("");}}>{t("恢复主题外观","Restore theme")}</button>
    </div>
    <div className="studio-row">
      <input type="text" value={name} maxLength={32} placeholder={t("预设名称","Preset name")} onChange={e=>setName(e.target.value)}/>
      <button className="ghost-btn small" disabled={!valid||busy||!name.trim()} onClick={()=>{
        if(presets.some(p=>p.name===name.trim())) return say(t("请使用其他名称","Choose another name"));
        update({designPresets:[...presets,{name:name.trim(),design:d}]});setName("");say(t("已保存到本机","Saved locally"));
      }}>{t("保存预设","Save preset")}</button>
      {chooser(true)}
      <button className="ghost-btn small" disabled={busy||!valid} onClick={()=>downloadText(JSON.stringify(d),safeFileName(name||"HaoNice")+".json","application/json")}>{t("导出 JSON","Export JSON")}</button>
    </div>
    <div className="studio-row">{presets.map((p,i)=><span key={i}>
      <button className="preset-chip" onClick={()=>load(p.design)}>{p.name}</button>
      <button className="ghost-btn small" aria-label={t("删除","Delete ")+p.name} onClick={()=>{
        if(window.confirm(t("删除预设？","Delete preset?"))) update({designPresets:presets.filter((_,j)=>i!==j)});
      }}>×</button>
    </span>)}</div>
    <div role="status">{valid?message:t("请填写有效的 HTTPS 图片地址","Enter a valid HTTPS image URL")}</div>
  </div>;
}
