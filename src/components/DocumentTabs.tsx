import React,{useEffect,useRef} from "react";
import {FileText, X} from "lucide-react";
import type {Doc} from "../lib/types";
import "../styles/workbench.css";

export function DocumentTabs({docs,ids,active,select,close,en}:{
  docs:Doc[]; ids:string[]; active:string; select:(id:string)=>void;
  close:(id:string)=>void; en:boolean;
}) {
  const strip = useRef<HTMLElement>(null);
  useEffect(()=>{
    strip.current?.querySelector('[aria-current="page"]')?.scrollIntoView({block:"nearest",inline:"nearest"});
  },[active,ids]);
  const byId = new Map(docs.map(d=>[d.id,d]));
  return <nav ref={strip} className="doc-strip" aria-label={en?"Open documents":"已打开的文章"}>
    {ids.map(id=>{
      const doc=byId.get(id);
      if(!doc) return null;
      const title=doc.title || (en?"Untitled":"未命名文章");
      return <div key={id} className="doc-tab" aria-current={id===active?"page":undefined}>
        <button className="tab-select" title={title} onClick={()=>select(id)}>
          <FileText size={13}/><span>{title}</span>
        </button>
        {ids.length>1 && <button className="tab-close" title={en?"Close tab":"关闭标签"}
          aria-label={(en?"Close ":"关闭标签 ")+title} onClick={()=>close(id)}><X size={13}/></button>}
      </div>;
    })}
  </nav>;
}
