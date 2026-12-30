import {backgroundStyle, type Background} from "../lib/background";
import React, {useEffect, useMemo, useState} from "react";
import {ChevronLeft, ChevronRight, Eye, Heart, Search, Sparkles, X} from "lucide-react";
import {Modal} from "./Modal";
import {THEMES, type Theme, type ThemeMood} from "../lib/themes";

interface ThemeModalProps {
  backgrounds?: Record<string,Background>;
  currentThemeId: string;
  favoriteThemes: string[];
  onApply: (themeId: string) => void;
  onToggleFavorite: (themeId: string) => void;
  onClose: () => void;
}

type TabKey = "all" | "fav" | "dark" | "minimal";

const MOOD_LABEL: Record<ThemeMood, string> = {
  light: "浅色",
  dark: "深色",
  minimal: "极简",
  creative: "创意",
};

const PAGE_SIZE = 12;

export const ThemeModal: React.FC<ThemeModalProps> = ({
  backgrounds,
  currentThemeId,
  favoriteThemes,
  onApply,
  onToggleFavorite,
  onClose,
}) => {
  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const counts = useMemo(
    () => ({
      all: THEMES.length,
      fav: THEMES.filter((t) => favoriteThemes.includes(t.id)).length,
      dark: THEMES.filter((t) => t.mood === "dark").length,
      minimal: THEMES.filter((t) => t.mood === "minimal").length,
    }),
    [favoriteThemes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return THEMES.filter((theme) => {
      if (tab === "fav" && !favoriteThemes.includes(theme.id)) return false;
      if (tab === "dark" && theme.mood !== "dark") return false;
      if (tab === "minimal" && theme.mood !== "minimal") return false;
      if (!q) return true;
      return (
        theme.name.toLowerCase().includes(q) ||
        theme.author.toLowerCase().includes(q) ||
        theme.description.toLowerCase().includes(q)
      );
    });
  }, [tab, query, favoriteThemes]);

  useEffect(() => {
    setPage(1);
  }, [tab, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const pageThemes = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const currentTheme = THEMES.find((t) => t.id === currentThemeId);

  const tabs: {key: TabKey; label: string}[] = [
    {key: "all", label: "全部主题"},
    {key: "fav", label: "我的收藏"},
    {key: "dark", label: "深色"},
    {key: "minimal", label: "极简"},
  ];

  return (
    <Modal
      title={
        <span className="theme-modal-title">
          主题库 <span className="title-count">{THEMES.length}</span>
        </span>
      }
      subtitle="点击任意主题即可实时应用。所有主题均已适配公众号内联样式复制。"
      onClose={onClose}
      width={1080}
      className="theme-modal"
      bodyClassName="theme-modal-body"
    >
      <div className="theme-toolbar">
        <div className="theme-tabs" role="tablist" aria-label="主题分类">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`theme-tab ${tab === t.key ? "active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              <span className="theme-tab-count">{counts[t.key]}</span>
            </button>
          ))}
        </div>
        <div className="theme-search">
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索主题名、作者或风格…"
            aria-label="搜索主题"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="清空搜索">
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {pageThemes.length === 0 ? (
        <div className="theme-empty">
          <div className="theme-empty-icon">
            <Heart size={24} />
          </div>
          <div className="theme-empty-title">{tab === "fav" ? "还没有收藏的主题" : "没有找到匹配的主题"}</div>
          <div className="theme-empty-text">
            {tab === "fav" ? "点击主题卡片右上角的心形图标，把喜欢的主题收藏到这里。" : "换一个关键词，或者浏览全部主题。"}
          </div>
          <button type="button" className="ghost-btn" onClick={() => { setTab("all"); setQuery(""); }}>
            <Sparkles size={14} /> 浏览全部主题
          </button>
        </div>
      ) : (
        <div className="theme-grid">
          {pageThemes.map((theme: Theme) => {
            const active = theme.id === currentThemeId;
            const fav = favoriteThemes.includes(theme.id);
            return (
              <div
                key={theme.id}
                className={`theme-card ${active ? "active" : ""}`}
                role="button"
                tabIndex={0}
                onClick={() => {
                  onApply(theme.id);
                  onClose();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onApply(theme.id);
                    onClose();
                  }
                }}
                aria-label={`使用主题 ${theme.name}`}
              >
                <div className="theme-card-preview">
                  <div className="nice-content theme-sample" data-theme={theme.id} style={backgroundStyle(theme.id,backgrounds?.[theme.id])} aria-hidden="true">
                    <h2>{theme.name}</h2>
                    <p>浩Nice · <strong>Markdown</strong> / 01</p>
                    <blockquote>Less noise, more focus.</blockquote>
                  </div>
                  <span className="theme-mood-tag">{MOOD_LABEL[theme.mood]}</span>
                  {theme.isNew && <span className="theme-new-tag">NEW</span>}
                  <button
                    type="button"
                    className={`theme-fav-btn ${fav ? "is-fav" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(theme.id);
                    }}
                    title={fav ? "取消收藏" : "收藏主题"}
                    aria-label={fav ? `取消收藏${theme.name}` : `收藏${theme.name}`}
                  >
                    <Heart size={15} fill={fav ? "currentColor" : "none"} />
                  </button>
                  <div className="theme-card-hover">
                    <span>
                      <Eye size={14} /> {active ? "当前主题" : "点击应用"}
                    </span>
                  </div>
                </div>
                <div className="theme-card-info">
                  <div className="theme-card-text">
                    <div className="theme-card-name">{theme.name}</div>
                    <div className="theme-card-author" title={theme.description}>
                      {theme.author}
                    </div>
                  </div>
                  <span className={`theme-use-btn ${active ? "active" : ""}`}>
                    {active ? "使用中" : "使用"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="theme-modal-foot">
        <div className="theme-current-info">
          {currentTheme && (
            <>
              <span className="theme-dot" style={{backgroundColor: currentTheme.accent}} />
              <span>
                当前主题：<strong>{currentTheme.name}</strong> · {currentTheme.author}
              </span>
            </>
          )}
        </div>
        {pageCount > 1 && (
          <div className="pagination" role="navigation" aria-label="主题分页">
            <button
              type="button"
              className="page-btn"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="上一页"
            >
              <ChevronLeft size={15} />
            </button>
            {Array.from({length: pageCount}, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                className={`page-btn page-num ${n === safePage ? "active" : ""}`}
                onClick={() => setPage(n)}
                aria-current={n === safePage ? "page" : undefined}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className="page-btn"
              disabled={safePage >= pageCount}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              aria-label="下一页"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        )}
        <button type="button" className="ghost-btn theme-done-btn" onClick={onClose}>
          完成
        </button>
      </div>
    </Modal>
  );
};
