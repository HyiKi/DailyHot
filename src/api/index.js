import request from "@/api/request";
import { normalizeBoard } from "./boards.mjs";

export async function getHotLists(type, isNew = false, params) {
  if (!/^[\w-]+$/.test(type)) throw new Error("榜单名称无效");
  const { data } = await request.get("/" + type, { params: { ...params, cache: !isNew } });
  return normalizeBoard(data);
}
