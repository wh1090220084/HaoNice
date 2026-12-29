import React,{useEffect,useState} from "react";
import type {Settings} from "../lib/types";
import {examplePlugin,installed,validatePlugin,type WritingPlugin} from "../lib/plugins";
import {downloadText} from "../lib/utils";
import "../styles/extensions.css";

function Updates({en}:{en:boolean}){
  const api=window.markniceDesktop;
  const [info,set]=useState<DesktopUpdate>();
  const [failed,error]=useState(false);
  const t=(zh:string,eng:string)=>en?eng:zh;
  const call=(action:Parameters<MarkniceDesktopApi["service"]>[0])=>{
    error(false);
    void api?.service(action).then(set).catch(()=>error(true));
  };
  useEffect(()=>{
    if(!api) return;
    const unsubscribe=api.subscribeUpdates(set);
    call("state");
    return unsubscribe;
  },[api]);
  if(failed) return <p role="alert">{t("无法连接桌面服务","Desktop service unavailable")}</p>;
  if(!info) return null;
  const status={
    idle:t("尚未检查","Not checked"),
    checking:t("正在检查…","Checking…"),
    available:t("发现正式版 ","New release ")+info.latest,
    downloading:t("正在下载和校验 ","Downloading and verifying ")+info.progress+"%",
    current:t("没有更新的正式版","No newer stable release"),
    ready:t("已校验并准备就绪，下次启动时更新到 ","Ready for next launch · ")+info.latest,
    invalid:t("发布包或校验值异常，更新已停止","Invalid release or checksum. Update stopped."),
    failed:t("检查或下载失败，请检查网络和磁盘空间","Update failed. Check connection and disk space.")
  };
  return <section className="extension-box">
    <h3>HaoNice {info.version}</h3>
    {info.supported?<><label><input type="checkbox" className="update-auto" checked={info.auto}
      onChange={e=>{set({...info,auto:e.target.checked});call(e.target.checked?"enable":"disable");}}/> {t("启动时自动检查更新（每天一次）","Check on launch, once a day")}</label>
    <p>{t("只检查 GitHub 正式版。确认下载后，下次启动自动切换，原版保留。","Stable GitHub releases only. Confirm to download and switch at next launch. Previous build retained.")}</p>
    <div role="status">{status[info.status]}</div>
    {info.status==="downloading" && <progress value={info.progress} max={100}/>}
    <div className="extension-actions">
      <button className="ghost-btn small" disabled={["checking","downloading","ready"].includes(info.status)} onClick={()=>call("check")}>{t("检查更新","Check for updates")}</button>
      {info.status==="available" && <button className="primary-btn" onClick={()=>call("install")}>{t("下载更新","Download update")}</button>}
      {!!info.last && <small>{new Date(info.last).toLocaleString()}</small>}
    </div></>:<p>{t("自动更新适用于 Windows x64 打包版","Updates require a packaged Windows x64 build")}</p>}
  </section>;
}

export function ExtensionCenter({settings,update}:{settings:Settings;update:(patch:Partial<Settings>)=>void}){
  const en=settings.language==="en";
  const t=(zh:string,eng:string)=>en?eng:zh;
  const list=installed(settings);
  const disabled=Array.isArray(settings.disabledPlugins)?settings.disabledPlugins:[];
  const [pending,setPending]=useState<WritingPlugin>();
  const [message,say]=useState("");
  const [remove,confirmRemove]=useState("");
  async function read(file:File){
    setPending(undefined);
    try{
      if(file.size>65536) throw Error();
      const p=validatePlugin(JSON.parse(await file.text()));
      if(list.length>=32||list.some(item=>item.id===p.id)) return say(t("已存在相同 ID 或达到 32 个插件上限","Duplicate ID or 32 plugin limit reached"));
      setPending(p);say("");
    }catch{say(t("无效的写作插件，请检查格式和大小（64 KB 以内）","Invalid plugin format or file larger than 64 KB"));}
  }
  return <div className="extension-center">
    <Updates en={en}/>
    <section className="extension-box">
      <h3>{t("写作插件","Writing extensions")}</h3>
      <p>{t("编辑器内按 Ctrl + Shift + P 打开命令面板。插件仅提供 Markdown 模板，不运行脚本。执行命令会替换选区，预览可能加载模板中的远程图片。","Press Ctrl + Shift + P in the editor. Plugins supply Markdown templates, without scripts. Commands replace the selection. Preview may load remote images.")}</p>
      <div className="extension-actions">
        <label className="primary-btn">{t("导入插件","Import plugin")}
          <input hidden type="file" accept=".json" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void read(file);}}/>
        </label>
        <button className="ghost-btn small" onClick={()=>downloadText(JSON.stringify(examplePlugin,null,2),"lab.notes.json","application/json")}>{t("下载示例","Save example")}</button>
      </div>
      <div role="status">{message}</div>
      {pending && <div className="plugin-preview"><strong>{pending.name} · {pending.id} · {pending.version}</strong>
        {pending.commands.map(c=><details key={c.title}><summary>{c.title}</summary><pre>{c.template}</pre></details>)}
        <button className="primary-btn plugin-install" onClick={()=>{update({plugins:[...list,pending]});setPending(undefined);}}>{t("确认安装","Install")}</button>
        <button className="ghost-btn" onClick={()=>setPending(undefined)}>{t("取消","Cancel")}</button>
      </div>}
      {[{id:"@text",name:t("文字工具","Text tools"),version:t("内置","Built in")},...list].map(p=><div className="plugin-row" key={p.id}>
        <div><strong>{p.name}</strong><small>{p.id} · {p.version}</small></div>
        <button type="button" className={"switch "+(disabled.includes(p.id)?"":"on")} role="switch" aria-label={p.name} aria-checked={!disabled.includes(p.id)}
          onClick={()=>update({disabledPlugins:disabled.includes(p.id)?disabled.filter(id=>id!==p.id):[...disabled,p.id]})}><span/></button>
        {p.id!=="@text" && <button className="ghost-btn small" onClick={()=>{
          if(remove!==p.id) return confirmRemove(p.id);
          update({plugins:list.filter(item=>item.id!==p.id),disabledPlugins:disabled.filter(id=>id!==p.id)});
          confirmRemove("");
        }}>{remove===p.id?t("确认卸载","Confirm"):t("卸载","Remove")}</button>}
      </div>)}
    </section>
  </div>;
}
