import {useEffect, useState} from "react";

/**
 * 防抖值：当 resetKey 变化（例如切换文章）时立即返回新值，避免预览闪现旧内容。
 */
export function useDebouncedValue<T>(value: T, delay: number, resetKey?: string | number): T {
  const [state, setState] = useState<{value: T; key?: string | number}>({value, key: resetKey});

  useEffect(() => {
    if (state.key !== resetKey) {
      setState({value, key: resetKey});
      return;
    }
    const timer = window.setTimeout(() => {
      setState({value, key: resetKey});
    }, delay);
    return () => window.clearTimeout(timer);
  }, [value, delay, resetKey, state.key]);

  if (state.key !== resetKey) return value;
  return state.value;
}

/** 响应式媒体查询 Hook */
export function useMediaQuery(query: string): boolean {
  const getMatch = () => (typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState<boolean>(getMatch);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    if (mql.addEventListener) mql.addEventListener("change", onChange);
    else mql.addListener(onChange);
    return () => {
      if (mql.removeEventListener) mql.removeEventListener("change", onChange);
      else mql.removeListener(onChange);
    };
  }, [query]);

  return matches;
}
