import React,{useState} from "react";
import type {EditorView} from "@codemirror/view";
import type {Settings} from "../lib/types";
import {commandsFor,applyCommand} from "../lib/plugins";
import {Modal} from "./Modal";

export function CommandPalette({settings,view,close}:{settings:Settings;view:EditorView;close:()=>void}){
  const input=React.useRef<HTMLInputElement>(null);
  React.useEffect(()=>{
    const timer=setTimeout(()=>input.current?.focus(),60);
    return ()=>clearTimeout(timer);
  },[]);
  const [q,search]=useState("");
  const [error,setError]=useState(false);
  const [index,select]=useState(0);
  const en=settings.language==="en";
  const entries=commandsFor(settings).filter(c=>(c.name+c.group).toLowerCase().includes(q.toLowerCase()));
  function run(i:number){
    if(!entries[i]) return;
    if(!applyCommand(view,entries[i]))return setError(true);
    close();
  }
  return <Modal width={490} title={en?"Writing commands":"写作命令"} onClose={close}>
    <div className="command-list">
      <input ref={input} placeholder={en?"Search commands":"搜索命令"} value={q} onChange={e=>{search(e.target.value);select(0);setError(false);}}
        onKeyDown={e=>{
          if(e.nativeEvent.isComposing || !entries.length)return;
          if(e.key==="Enter"){e.preventDefault();run(index);}
          if(["ArrowUp","ArrowDown"].includes(e.key)){
            e.preventDefault();
            const n=(index+(e.key==="ArrowUp"?-1:1)+entries.length)%entries.length;
            select(n);e.currentTarget.parentElement?.querySelectorAll("button")[n]?.scrollIntoView({block:"nearest"});
          }
        }}/>
      {error && <p>{en?"Select text first":"请先选中需要处理的文字"}</p>}
      {!entries.length && <p>{en?"No commands. Manage extensions in Settings.":"没有匹配命令，可前往设置管理插件。"}</p>}
      {entries.map((item,i)=><button key={i} className={i===index?"selected":""} onClick={()=>run(i)}>{item.name}<small>{item.group}</small></button>)}
    </div>
  </Modal>;
}
