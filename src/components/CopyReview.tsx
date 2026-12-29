import React, {useMemo, useState} from "react";
import {Modal} from "./Modal";
import type {InlineExportResult} from "../lib/exporter";

export function CopyReview({data, en, close, submit}: {
  data: InlineExportResult;
  en: boolean;
  close: () => void;
  submit: (result: InlineExportResult) => void;
}) {
  const [urls, setUrls] = useState<Record<number,string>>({});
  const [failed, setFailed] = useState(0);
  const result = useMemo(() => {
    const doc = new DOMParser().parseFromString(data.html, "text/html");
    const images = Array.from(doc.images);
    const local = images.filter(i => !/^https?:\/\//i.test(i.getAttribute("src") || ""));
    let invalid = false;
    local.forEach((img, i) => {
      const url = urls[i]?.trim();
      if (!url) return;
      if (!URL.canParse(url) || !url.startsWith("https://")) invalid = true;
      else img.src = url;
    });
    return {local, invalid, html: doc.body.innerHTML, count: images.length,
      tables: doc.querySelectorAll("table").length, remaining: local.filter(img => !img.src.startsWith("https://")).length};
  }, [data, urls]);
  return <Modal title={en ? "Review WeChat copy" : "公众号复制检查"} width={560} onClose={close}
    footer={<button className="primary-btn" disabled={result.invalid} onClick={() => submit({...data, html: result.html,
      hasLocalImages: !!result.remaining})}>{en ? "Copy now" : "确认复制"}</button>}>
    <div style={{padding:16, lineHeight:1.7}}>
      {en ? "Images / tables / local images / load errors" : "图片 / 表格 / 本地图片 / 加载失败"}　
      {[result.count,result.tables,result.remaining,failed].join(" / ")}
      <p>{en ? "Mobile simulation. WeChat may strip backgrounds and embedded images. Replace local images below for this copy only."
        : "以下为手机模拟预览。公众号可能过滤背景和内嵌图片。可下载本地图片并填写托管地址，仅本次复制生效。"}</p>
      {result.local.map((img,i) => <div key={i} style={{display:"flex",gap:8,marginBottom:8}}>
        {/^data:image\/(png|jpeg|webp|gif);/i.test(img.src) ?
          <a href={img.src} download={"image-"+(i+1)+"."+img.src.split(/[;/]/)[1]} title={img.alt}>
            {en ? "Download" : "下载"} #{i+1}</a> : <span>#{i+1}</span>}
        <input type="url" style={{flex:1,minWidth:0}} placeholder="https://…" value={urls[i] || ""}
          onChange={e => setUrls({...urls,[i]:e.target.value})}/>
      </div>)}
      {result.invalid && <p role="alert">{en ? "Enter a valid HTTPS address." : "请填写有效的 HTTPS 地址。"}</p>}
      <iframe title="WeChat" sandbox="allow-same-origin" referrerPolicy="no-referrer"
        style={{display:"block",width:375,maxWidth:"100%",height:380,border:"1px solid #aaa5",margin:"12px auto",background:"white"}}
        srcDoc={result.html} onLoad={e => setFailed(Array.from(e.currentTarget.contentDocument?.images || [])
          .filter(img => img.complete && !img.naturalWidth).length)}/>
    </div>
  </Modal>;
}
