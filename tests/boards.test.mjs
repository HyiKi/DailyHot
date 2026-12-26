import test from "node:test";
import assert from "node:assert/strict";
import { normalizeBoard, boardLabel, openArticle } from "../src/api/boards.mjs";

test("HTTP 200 is insufficient for missing titles or unusable links", () => {
  for (const data of [null, [], [{ url: "https://www.baidu.com/s?wd=undefined" }],
    [{ title: "失效", url: "https://www.163.com/dy/article/undefined.html" }],
    [{ title: "失效", url: "javascript:void(0)" }]]) {
    assert.throws(() => normalizeBoard({ code: 200, data }));
  }
  assert.throws(() => normalizeBoard({ code: 502, data: [] }));
});

test("A single valid URL works on both platforms and duplicate entries are filtered", () => {
  const first = { title: "只有移动链接", mobileUrl: "https://m.example.org/article" };
  const second = { title: "只有桌面链接", url: "https://example.org/article" };
  const result = normalizeBoard({ code: 200, data: [first, second, null, second] });
  assert.equal(result.total, 2);
  assert.equal(result.data[0].url, first.mobileUrl);
  assert.equal(result.data[1].mobileUrl, second.url);
});

test("Article links follow device size and existing open preference", () => {
  const urls = [];
  globalThis.window = {
    innerWidth: 390,
    open: (url, target, features) => urls.push([url, target, features]),
    location: { assign: url => urls.push(url) },
  };
  try {
    const item = { url: "https://example.org/a", mobileUrl: "https://m.example.org/a" };
    openArticle(item, "open");
    window.innerWidth = 1200;
    openArticle(item, "href");
    assert.deepEqual(urls, [[item.mobileUrl, "_blank", "noopener,noreferrer"], item.url]);
  } finally {
    delete globalThis.window;
  }
});

test("An archive is distinguished from live rankings", () => {
  assert.equal(boardLabel({ source: "justjavac/weibo-trending-hot-search" }), "热搜汇总 · 归档");
  assert.equal(boardLabel({ type: "热搜榜" }), "热搜榜");
});
