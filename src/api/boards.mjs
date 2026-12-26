function validLink(value) {
  if (typeof value !== "string" || /(?:^|[/?=&])(undefined|null)(?:[./?&#]|$)/i.test(value)) return "";
  try {
    const url = new URL(value);
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch {
    return "";
  }
  return "";
}

export function normalizeBoard(result) {
  if (result?.code !== 200 || !Array.isArray(result.data)) throw new Error("榜单暂不可用");
  const seen = new Set();
  const data = [];
  for (const item of result.data) {
    const title = typeof item?.title === "string" ? item.title.trim() : "";
    const mobile = validLink(item?.mobileUrl);
    const url = validLink(item?.url) || mobile;
    if (!title || !url || seen.has(url)) continue;
    seen.add(url);
    data.push({ ...item, title, url, mobileUrl: mobile || url });
  }
  if (!data.length) throw new Error("未收到有效的榜单内容");
  return { ...result, data, total: data.length };
}

export function openArticle(item, preference) {
  const url = window.innerWidth > 680 ? item.url : item.mobileUrl;
  if (preference === "href") window.location.assign(url);
  else window.open(url, "_blank", "noopener,noreferrer");
}

export function boardLabel(board) {
  if (board?.source === "justjavac/weibo-trending-hot-search") return "热搜汇总 · 归档";
  return board?.type || board?.subtitle || "";
}
