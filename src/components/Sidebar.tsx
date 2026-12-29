import React, {useEffect, useMemo, useRef, useState} from "react";
import {
  Copy,
  FilePlus2,
  FileText,
  MoreHorizontal,
  PencilLine,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type {AppActions} from "../lib/actions";
import type {Doc} from "../lib/types";
import {TopicDialog,TopicGroup,dragType} from "./TopicGroup";
import {LibraryFolders} from "./LibraryFolders";
import {TEMPLATES} from "../lib/templates";
import {getTheme} from "../lib/themes";
import {countWords, excerptOf, formatDate} from "../lib/utils";

interface SidebarProps {
  en:boolean;
  names:string[];
  organize:(names:string[],ids:string[],target:string)=>void;
  docs: Doc[];
  activeId: string;
  actions: AppActions;
}

export const Sidebar: React.FC<SidebarProps> = ({docs,activeId,actions,en,names,organize}) => {
  const [folder,setFolder]=useState("");
  const activeDoc=docs.find(d=>d.id===activeId)!;
  const [editing,setEditing]=useState<string|null>(null);
  const [collapsed,fold]=useState<string[]>([]);
  const dragged=useRef("");
  const topics=Array.from(new Set([...(Array.isArray(names)?names:[]),...docs.map(d=>d.folder)]
    .filter((s):s is string=>typeof s==="string"&&!!s.trim())));
  const reveal=(target:string)=>{
    fold(old=>old.filter(v=>v!==target));
    setQuery("");setOnlyFav(false);
  };
  const move=(id:string,target:string)=>{
    if(!docs.some(d=>d.id===id))return;
    organize(target && !topics.includes(target)?[target,...topics]:topics,[id],target);
    reveal(target);
  };
  const [tab, setTab] = useState<"docs" | "templates">("docs");
  const [query, setQuery] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const [menuDocId, setMenuDocId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuDocId) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".doc-item-menu-wrap")) setMenuDocId(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuDocId(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuDocId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs
      .filter(d=>!folder || (folder==="-" ? !d.folder : d.folder===folder.slice(2)))
      .filter((d) => (onlyFav ? d.favorite : true))
      .filter((d) => {
        if (!q) return true;
        return d.title.toLowerCase().includes(q) || d.content.toLowerCase().includes(q);
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [docs, onlyFav, query, folder]);

  const groups=new Map<string,Doc[]>();
  for(const topic of [...topics,""]){
    if(!folder || folder===(topic?"f:"+topic:"-"))groups.set(topic,[]);
  }
  for(const doc of filtered)groups.get(doc.folder||"")?.push(doc);
  const favoriteCount = docs.filter((d) => d.favorite).length;

  return (
    <aside className="sidebar" aria-label="文档库">
      <div className="sidebar-head">
        <div className="sidebar-title-row">
          <div>
            <div className="sidebar-eyebrow">LOCAL WORKSPACE</div>
            <div className="sidebar-title">我的工作台</div>
          </div>
          <button
            type="button"
            className="new-doc-btn"
            onClick={actions.newDoc}
            title="新建文章"
            aria-label="新建文章"
          >
            <Plus size={17} />
          </button>
        </div>
        <div className="sidebar-tabs" role="tablist" aria-label="侧栏视图">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "docs"}
            className={`sidebar-tab ${tab === "docs" ? "active" : ""}`}
            onClick={() => setTab("docs")}
          >
            文章
            <span className="tab-count">{docs.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "templates"}
            className={`sidebar-tab ${tab === "templates" ? "active" : ""}`}
            onClick={() => setTab("templates")}
          >
            模板
            <span className="tab-count">{TEMPLATES.length}</span>
          </button>
        </div>
      </div>

      {tab === "docs" ? (
        <>
          <div className="sidebar-tools">
            <div className="search-box">
              <Search size={15} className="search-icon" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索文章标题或正文…"
                aria-label="搜索文章"
              />
              {query && (
                <button type="button" className="search-clear" onClick={() => setQuery("")} aria-label="清空搜索">
                  <X size={13} />
                </button>
              )}
            </div>
            {editing!==null && <TopicDialog name={editing||undefined} topics={topics} en={en} close={()=>setEditing(null)}
              save={value=>{
                const ids=editing?docs.filter(d=>d.folder===editing).map(d=>d.id):[];
                const next=editing?topics.map(t=>t===editing?value:t).filter(Boolean):[value,...topics];
                organize(next,ids,value);
                setFolder("");reveal(value);
                listRef.current?.scrollTo(0,0);
              }}/>}
            <LibraryFolders folders={topics} create={()=>setEditing("")} active={activeDoc} filter={folder} setFilter={setFolder} en={en}
              move={value=>move(activeId,value)}/>
            <div className="filter-row">
              <button
                type="button"
                className={`filter-pill ${!onlyFav ? "active" : ""}`}
                onClick={() => setOnlyFav(false)}
              >
                全部 {docs.length}
              </button>
              <button
                type="button"
                className={`filter-pill ${onlyFav ? "active" : ""}`}
                onClick={() => setOnlyFav(true)}
              >
                <Star size={12} /> 收藏 {favoriteCount}
              </button>
              <button type="button" className="new-link-btn" onClick={actions.newDoc}>
                <FilePlus2 size={13} /> 新建
              </button>
            </div>
          </div>

          <div className="sidebar-list" ref={listRef}>
            {filtered.length === 0 && (query.trim() || onlyFav) ? (
              <div className="sidebar-empty">
                <div className="sidebar-empty-icon">
                  {query ? <Search size={20} /> : <FileText size={20} />}
                </div>
                <div className="sidebar-empty-title">{query || folder ? "没有找到匹配的文章" : "还没有收藏的文章"}</div>
                <div className="sidebar-empty-text">
                  {query ? "换个关键词试试，或者新建一篇文章。" : "点击文章右上角的星标，把常用文章收藏起来。"}
                </div>
                <button type="button" className="ghost-btn" onClick={() => actions.newDoc()}>
                  <Plus size={14} /> 新建文章
                </button>
              </div>
            ) : (
              Array.from(groups,([topic,items])=>{
                if(!items.length && (query.trim()||onlyFav))return null;
                const open=!collapsed.includes(topic)||!!query.trim();
                return <TopicGroup key={topic} name={topic} count={items.length} en={en} open={open}
                  toggle={()=>fold(old=>old.includes(topic)?old.filter(v=>v!==topic):[...old,topic])}
                  edit={()=>setEditing(topic)}
                  drop={id=>{
                    if(id!==dragged.current)return;
                    dragged.current="";
                    move(id,topic);
                  }}>
                {items.map((doc) => {
                const active = doc.id === activeId;
                const theme = getTheme(doc.themeId);
                const stats = countWords(doc.content);
                return (
                  <div
                    key={doc.id}
                    draggable
                    onDragStart={e=>{
                      dragged.current=doc.id;
                      e.dataTransfer.effectAllowed="move";
                      e.dataTransfer.setData(dragType,doc.id);
                      setMenuDocId(null);
                    }}
                    onDragEnd={()=>{dragged.current="";}}
                    className={`doc-item ${active ? "active" : ""}`}
                    onClick={() => actions.selectDoc(doc.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        actions.selectDoc(doc.id);
                      }
                    }}
                    aria-current={active ? "true" : undefined}
                  >
                    <div className="doc-item-head">
                      <span className="doc-item-title" title={doc.title}>
                        {doc.title || "未命名文章"}
                      </span>
                      <div className="doc-item-actions">
                        <button
                          type="button"
                          className={`doc-icon-btn star-btn ${doc.favorite ? "is-fav" : ""}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            actions.toggleFavoriteDoc(doc.id);
                          }}
                          title={doc.favorite ? "取消收藏" : "收藏文章"}
                          aria-label={doc.favorite ? "取消收藏" : "收藏文章"}
                        >
                          <Star size={14} fill={doc.favorite ? "currentColor" : "none"} />
                        </button>
                        <div className="doc-item-menu-wrap">
                          <button
                            type="button"
                            className="doc-icon-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuDocId(menuDocId === doc.id ? null : doc.id);
                            }}
                            title="更多操作"
                            aria-label="更多操作"
                          >
                            <MoreHorizontal size={15} />
                          </button>
                          {menuDocId === doc.id && (
                            <div className="doc-menu" role="menu" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                className="doc-menu-item"
                                onClick={() => {
                                  setMenuDocId(null);
                                  actions.requestRename(doc.id);
                                }}
                              >
                                <PencilLine size={14} /> 重命名
                              </button>
                              <button
                                type="button"
                                className="doc-menu-item"
                                onClick={() => {
                                  setMenuDocId(null);
                                  actions.duplicateDoc(doc.id);
                                }}
                              >
                                <Copy size={14} /> 复制一份
                              </button>
                              <button
                                type="button"
                                className="doc-menu-item"
                                onClick={() => {
                                  setMenuDocId(null);
                                  actions.toggleFavoriteDoc(doc.id);
                                }}
                              >
                                <Star size={14} /> {doc.favorite ? "取消收藏" : "收藏文章"}
                              </button>
                              <div className="doc-menu-divider" />
                              <button
                                type="button"
                                className="doc-menu-item danger"
                                onClick={() => {
                                  setMenuDocId(null);
                                  actions.requestDelete(doc.id);
                                }}
                              >
                                <Trash2 size={14} /> 删除文章
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="doc-item-excerpt">{excerptOf(doc.content, 58) || "空白文章，点击开始写作…"}</div>
                    <div className="doc-item-meta">
                      <span>{formatDate(doc.updatedAt)}</span>
                      <span className="dot">·</span>
                      <span>{`${stats.words} 字`}</span>
                      <span className="doc-theme-tag" title={`主题：${theme.name}`}>
                        <i style={{backgroundColor: theme.accent}} />
                        {theme.name}
                      </span>
                    </div>
                  </div>
                );
              })}
              </TopicGroup>;
              })
            )}
          </div>
        </>
      ) : (
        <div className="sidebar-list templates-list">
          <div className="templates-intro">
            选一个模板开始写作，生成后可以直接替换成你的内容。
          </div>
          {TEMPLATES.map((tpl) => (
            <button
              type="button"
              key={tpl.id}
              className="template-card"
              onClick={() => actions.applyTemplate(tpl)}
            >
              <span className="template-icon" style={{backgroundColor: `${tpl.accent}16`, color: tpl.accent}}>
                <FileText size={18} />
              </span>
              <span className="template-info">
                <span className="template-name-row">
                  <span className="template-name">{tpl.name}</span>
                  <span className="template-tag" style={{color: tpl.accent, backgroundColor: `${tpl.accent}12`}}>
                    {tpl.tag}
                  </span>
                </span>
                <span className="template-desc">{tpl.description}</span>
              </span>
              <span className="template-use">使用</span>
            </button>
          ))}
        </div>
      )}

      <div className="sidebar-foot">
        <ShieldCheck size={16} className="sidebar-foot-icon" />
        <div>
          <div className="sidebar-foot-title">本地优先 · 无需登录</div>
          <div className="sidebar-foot-text">文章与历史版本只保存在本机</div>
        </div>
      </div>
    </aside>
  );
};
