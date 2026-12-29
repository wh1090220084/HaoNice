import React,{useState} from "react";
import {ChevronRight,Folder,FolderOpen,PencilLine} from "lucide-react";
import {Modal} from "./Modal";

export const dragType="application/x-haonice-document";

export function TopicDialog({name,topics,en,save,close}:{
  name?:string;topics:string[];en:boolean;save:(value:string)=>void;close:()=>void;
}){
  const [text,set]=useState(name||"");
  const [deleting,remove]=useState(false);
  const t=(zh:string,eng:string)=>en?eng:zh;
  const value=text.trim();
  const duplicate=topics.some(s=>s!==name && s.toLowerCase()===value.toLowerCase()) ||
    ["未分类","unfiled"].includes(value.toLowerCase());
  const valid=!!value && !duplicate;
  const apply=()=>{if(deleting||valid){save(deleting?"":value);close();}};
  return <Modal width={400} title={name?t("管理文章主题","Manage topic"):t("新建一级主题","New topic")} onClose={close}
    footer={<div className="topic-actions">
      {name && <button className="ghost-btn" onClick={()=>remove(!deleting)}>{deleting?t("取消","Cancel"):t("删除主题","Delete topic")}</button>}
      <button className={deleting?"danger-solid-btn":"primary-btn"} disabled={!deleting&&!valid} onClick={apply}>
        {deleting?t("确认删除","Confirm deletion"):name?t("保存","Save"):t("创建","Create")}
      </button>
    </div>}>
    <div className="folder-form topic-form">
      {deleting?<p>{t("删除主题后，文章将移回未分类，正文和历史版本都会保留。","Articles will move to Unfiled. Content and versions are kept.")}</p>:<>
        <input autoFocus maxLength={48} value={text} onChange={e=>set(e.target.value)}
          placeholder={t("例如：目标检测","Example: Object detection")}
          onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing)apply();}}/>
        {duplicate&&<span role="alert">{t("名称已使用，请换一个。","This name is already in use.")}</span>}
      </>}
    </div>
  </Modal>;
}

export function TopicGroup({name,en,count,open,toggle,edit,drop,children}:{
  name:string;en:boolean;count:number;open:boolean;toggle:()=>void;edit:()=>void;drop:(id:string)=>void;children:React.ReactNode;
}){
  const [hover,setHover]=useState(false);
  const label=name||(en?"Unfiled":"未分类");
  const Icon=open?FolderOpen:Folder;
  return <section className={"topic-group"+(hover?" drop-target":"")} data-topic={name}
    onDragOver={e=>{
      if(!e.dataTransfer.types.includes(dragType))return;
      e.preventDefault();e.dataTransfer.dropEffect="move";setHover(true);
    }}
    onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setHover(false);}}
    onDrop={e=>{
      setHover(false);
      const id=e.dataTransfer.getData(dragType);
      if(id){e.preventDefault();drop(id);}
    }}>
    <div className="topic-heading">
      <button className="topic-toggle" aria-expanded={open} onClick={toggle} title={label}>
        <ChevronRight size={13}/><Icon size={16}/><span>{label}</span><small>{count}</small>
      </button>
      {name&&<button className="topic-edit" title={en?"Manage topic":"管理主题"} onClick={edit}><PencilLine size={14}/></button>}
    </div>
    {open && <div className="topic-items">{count?children:<div className="topic-empty">{en?"Drop articles here":"拖动文章到这里"}</div>}</div>}
  </section>;
}
