import type {EditorView} from "@codemirror/view";
import type {Settings} from "./types";

export interface WritingPlugin {
  api:1;
  id:string;
  name:string;
  version:string;
  commands:{title:string; template:string}[];
}
export const examplePlugin:WritingPlugin={
  api:1,id:"lab.notes",name:"实验笔记",version:"1.0.0",
  commands:[
    {title:"实验记录",template:"## {{date}} 实验记录\n\n**目的** {{selection}}\n\n- 条件：\n- 结果：\n- 下一步：\n"},
    {title:"待核实",template:"**待核实** {{selection}}"}
  ]
};
export function validatePlugin(value:unknown):WritingPlugin {
  const p=value as WritingPlugin;
  const text=(s:unknown,max:number)=>typeof s==="string" && !!s.trim() && s.length<=max;
  if(!p || p.api!==1 || typeof p.id!=="string" || !/^[a-z][a-z0-9.-]{1,47}$/.test(p.id) ||
     !text(p.name,36) || typeof p.version!=="string" || !/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(p.version) ||
     !Array.isArray(p.commands) || !p.commands.length || p.commands.length>12 ||
     Object.keys(p).some(k=>!["api","id","name","version","commands"].includes(k))) throw Error("plugin");
  const titles=new Set<string>();
  const commands=p.commands.map(c=>{
    if(!c||!text(c.title,40)||!text(c.template,4096)||titles.has(c.title)||
       Object.keys(c).some(k=>!["title","template"].includes(k))||
       c.template.split("{{selection}}").length>2) throw Error("command");
    titles.add(c.title);
    return {title:c.title,template:c.template};
  });
  return {api:1,id:p.id,version:p.version,name:p.name,commands};
}
export function installed(settings:Settings){
  const result:WritingPlugin[]=[];
  if(Array.isArray(settings.plugins)) for(const raw of settings.plugins.slice(0,32)){
    try {
      const plugin=validatePlugin(raw);
      if(!result.some(p=>p.id===plugin.id)) result.push(plugin);
    }catch { /* Skip malformed backup entries. */ }
  }
  return result;
}
export function commandsFor(settings:Settings){
  const en=settings.language==="en";
  const disabled=Array.isArray(settings.disabledPlugins)?settings.disabledPlugins:[];
  const commands:{name:string;group:string;render:(selection:string)=>string;selectionOnly?:boolean}[]=[];
  if(!disabled.includes("@text")){
    const group=en?"Text tools":"文字工具";
    commands.push({name:en?"Trim trailing spaces":"清除行尾空格",group,selectionOnly:true,render:s=>s.replace(/[ \t]+$/gm,"")},
      {name:en?"Quote selection":"多行引用",group,selectionOnly:true,render:s=>s.split("\n").map(l=>"> "+l).join("\n")},
      {name:en?"Insert date":"插入日期",group,render:()=>localDate()});
  }
  for(const p of installed(settings)) if(!disabled.includes(p.id)){
    for(const c of p.commands) commands.push({name:c.title,group:p.name,
      render:s=>c.template.replace(/\{\{(selection|date)\}\}/g,(_,key)=>key==="date"?localDate():s)});
  }
  return commands;
}
function localDate(){
  const now=new Date();
  return [now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
}
export function applyCommand(view:EditorView,command:ReturnType<typeof commandsFor>[number]){
  const {from,to}=view.state.selection.main;
  if(from===to && command.selectionOnly) return false;
  const insert=command.render(view.state.sliceDoc(from,to));
  view.dispatch({changes:{from,to,insert},selection:{anchor:from+insert.length},scrollIntoView:true,userEvent:"input"});
  view.focus();
  return true;
}
