import React,{useState} from "react";
import {FolderInput,FolderPlus} from "lucide-react";
import type {Doc} from "../lib/types";
import {Modal} from "./Modal";

export function LibraryFolders({folders,create,active,filter,setFilter,move,en}:{
 folders:string[];create:()=>void;active:Doc;filter:string;setFilter:(v:string)=>void;move:(v:string)=>void;en:boolean;
}) {
  const [draft,setDraft]=useState<string|null>(null);
  const add=en?"New topic":"新建一级主题";
  const label=en?"Move current article":"移动当前文章";
  const clear=en?"Unfiled":"未分类";
  const apply=()=>{
    const folder=draft?.trim()||"";
    move(folder);
    setFilter(folder?"f:"+folder:"-");
    setDraft(null);
  };
  return <div className="folder-tools">
    <select value={filter} onChange={e=>setFilter(e.target.value)} aria-label={en?"Filter by topic":"按文章主题筛选"}>
      <option value="">{en?"All topics":"全部文章主题"}</option>
      <option value="-">{clear}</option>
      {folders.map(f=><option key={f} value={"f:"+f}>{f}</option>)}
    </select>
    <button className="topic-add" title={add} aria-label={add} onClick={create}><FolderPlus size={17}/></button>
    <button className="topic-move" title={label} aria-label={label} onClick={()=>setDraft(active.folder||"")}><FolderInput size={16}/></button>
    {draft!==null && <Modal width={420} title={label} onClose={()=>setDraft(null)}
      footer={<button className="primary-btn folder-apply" onClick={apply}>{en?"Move":"移动"}</button>}>
      <div className="folder-form">
        <strong>{active.title}</strong>
        <p>{en?"Pick a topic or enter a new name. Leave blank to unfile.":"选择已有主题或输入新名称，留空移回未分类。"}</p>
        <input autoFocus maxLength={48} value={draft} list="folder-options" placeholder={clear}
          onChange={e=>setDraft(e.target.value)}
          onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing)apply();}}/>
        <datalist id="folder-options">{folders.map(f=><option key={f} value={f}/>)}</datalist>
      </div>
    </Modal>}
  </div>;
}
