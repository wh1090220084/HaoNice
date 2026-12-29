import React,{useState} from "react";
import type {EditorView} from "@codemirror/view";
import {GraduationCap} from "lucide-react";
import {Modal} from "./Modal";
import {insertBlock} from "../lib/editor";
import {renderMarkdown} from "../lib/markdown";

type Kind = "math"|"figure"|"table"|"cite";
const kinds:Kind[]=["math","figure","table","cite"];

export function ResearchTools({view,en}:{view:React.MutableRefObject<EditorView|null>;en:boolean}) {
  const [kind,choose]=useState<Kind|null>(null);
  const [fields,setFields]=useState<Record<Kind,string>>({math:"",figure:"",table:"",cite:""});
  const [inline,setInline]=useState(false);
  const t=(zh:string,eng:string)=>en?eng:zh;
  const label=t("科研写作","Research tools");
  const cm=view.current;
  const trigger=<button className="tool-text-btn research-open" title={label} aria-label={label}
    onClick={()=>{setFields({math:"",figure:"",table:"",cite:""});choose("math");}}>
    <GraduationCap size={16}/><span>{t("科研","Research")}</span></button>;
  if(!kind||!cm) return trigger;
  const source=cm.state.doc.toString();
  const {from,to}=cm.state.selection.main;
  const selection=source.slice(from,to);
  const value=fields[kind].trim();
  const set=(s:string)=>setFields({...fields,[kind]:s});
  const refs=Array.from(source.matchAll(/^\[\^(ref\d+)\]:[ \t]+(.+)$/gm));
  const next=(re:RegExp)=>{
    let n=0;
    for(const m of source.matchAll(re)) n=Math.max(n,Number(m[1]));
    return n+1;
  };
  const caption=kind==="figure"?t("图 ","Figure ")+next(/^(?:\*\*)?(?:图|Figure)\s*(\d+)/gm):
    t("表 ","Table ")+next(/^(?:\*\*)?(?:表|Table)\s*(\d+)/gm);
  const formula=inline?"$"+value+"$":"$$\n"+value+"\n$$";
  const finish=()=>{choose(null);cm.focus();};
  const cite=(key:string,description?:string)=>{
    const marker="[^"+key+"]";
    const prefix=/^\s*\$\$\s*$/.test(cm.state.doc.lineAt(to).text) ? "\n\n" : "";
    const insert=prefix+marker;
    const changes=[{from:to,insert}];
    if(description) changes.push({from:source.length,insert:"\n\n"+marker+": "+description.replace(/\s*\n\s*/g," ")+"\n"});
    cm.dispatch({changes,selection:{anchor:to+insert.length},scrollIntoView:true});
    finish();
  };
  const submit=()=>{
    if(!value) return;
    if(kind==="cite"){
      const existing=refs.find(m=>m[2].trim()===value);
      if(existing) cite(existing[1]);
      else cite("ref"+next(/\[\^ref(\d+)\]/g),value);
      return;
    }
    if(kind==="math"&&inline){
      cm.dispatch({changes:{from,to,insert:formula},selection:{anchor:from+formula.length},scrollIntoView:true});
    } else {
      if(kind!=="math" && selection) cm.dispatch({selection:{anchor:to}});
      insertBlock(cm,kind==="math"?formula:"**"+caption+"**　"+value);
    }
    finish();
  };
  return <>{trigger}<Modal title={label} width={550} onClose={finish}
    footer={<button className="primary-btn research-insert" disabled={!value} onClick={submit}>{t("插入","Insert")}</button>}>
    <div className="research-form">
      <div className="research-kinds">{kinds.map((k,i)=><button key={k} aria-pressed={kind===k}
        onClick={()=>choose(k)}>{t(["公式","图注","表题","参考文献"][i],["Equation","Figure","Table","Reference"][i])}</button>)}</div>
      {kind==="math" && <div>
        <label><input type="checkbox" checked={inline} onChange={e=>setInline(e.target.checked)}/> {t("行内公式","Inline math")}</label>
        {["\\frac{a}{b}","\\sum_{i=1}^{n} x_i","\\sqrt{x^2+y^2}"].map((s,i)=>
          <button className="preset-chip" key={s} onClick={()=>set(fields.math+s)}>{["a/b","∑","√"][i]}</button>)}
        {selection && <p>{t("插入公式会替换选中文字。","The equation will replace selected text.")}</p>}
      </div>}
      <textarea autoFocus rows={3} value={fields[kind]} onChange={e=>set(e.target.value)}
        placeholder={kind==="math"?t("输入 LaTeX，无需 $","LaTeX without $"):kind==="cite"?t("作者、标题、出处、年份、DOI","Authors, title, venue, year, DOI"):caption}/>
      {kind==="math" && value && <div className="math-sample" dangerouslySetInnerHTML={{__html:renderMarkdown(formula).html}}/>}
      {(kind==="figure"||kind==="table") && <p>{caption}　{value}</p>}
      {kind==="cite" && refs.map(m=><button key={m.index} className="ref-use" onClick={()=>cite(m[1])}>[{m[1]}] {m[2]}</button>)}
    </div>
  </Modal></>;
}
