<template>
  <div class="list">
    <n-space class="type" v-if="store.newsArr[0]">
      <n-tag
        round
        size="large"
        class="tag"
        v-for="item in store.newsArr.filter((item) => item.show)"
        :key="item.name"
        :type="item.name === listType ? 'primary' : 'default'"
        @click="changeType(item.name)"
      >
        {{ item.label }}
        <template #avatar>
          <img :src="`/logo/${item.name}.png`" alt="logo" class="logo" />
        </template>
      </n-tag>
    </n-space>
    <n-card class="card">
      <template #header>
        <Transition name="fade" mode="out-in">
          <n-text v-if="loadError">{{ currentBoard?.label || "榜单" }}</n-text>
          <template v-else-if="!listData">
            <div class="loading" style="height: 60px">
              <n-skeleton text round height="40px" />
            </div>
          </template>
          <template v-else>
            <div class="header">
              <div class="logo">
                <img :src="`/logo/${listType}.png`" alt="logo" />
              </div>
              <div class="name">
                <n-text class="title">{{ listData.title }}</n-text>
                <n-text class="subtitle" :depth="3">
                  {{ boardLabel(listData) }}
                </n-text>
              </div>
              <div class="data">
                <n-text
                  v-if="listData.total"
                  :depth="3"
                  class="total"
                  v-text="listData.total"
                />
                <n-text :depth="3" class="time" :title="listData.description" v-text="updateTime" />
              </div>
            </div>
          </template>
        </Transition>
      </template>
      <Transition name="fade" mode="out-in">
        <n-result v-if="loadError" status="warning" title="榜单暂时无法加载">
          <template #footer>
            <n-button @click="loadBoard(true)">重试</n-button>
          </template>
        </n-result>
        <template v-else-if="!listData">
          <div class="loading" style="flex-direction: column">
            <n-skeleton
              text
              round
              :repeat="20"
              height="40px"
              style="margin-bottom: 20px"
            />
          </div>
        </template>
        <template v-else>
          <div class="all">
            <n-list hoverable clickable style="width: 100%">
              <n-list-item
                v-for="(item, index) in listData.data.slice(
                  pageNumber * 20 - 20,
                  pageNumber * 20
                )"
                :key="item.url"
                @click="openArticle(item, store.linkOpenType)"
              >
                <template #prefix>
                  <n-text
                    class="num"
                    :class="
                      index + 1 + (pageNumber - 1) * 20 === 1
                        ? 'one'
                        : index + 1 + (pageNumber - 1) * 20 === 2
                        ? 'two'
                        : index + 1 + (pageNumber - 1) * 20 === 3
                        ? 'three'
                        : null
                    "
                    :depth="2"
                  >
                    {{ index + 1 + (pageNumber - 1) * 20 }}
                  </n-text>
                </template>
                <div class="text">
                  <n-text class="title" v-text="item.title" />
                  <n-text
                    v-if="item.desc"
                    class="desc"
                    :depth="3"
                    v-text="item.desc"
                  />
                </div>
                <div class="message">
                  <div class="hot" v-if="item.hot">
                    <n-icon :depth="3" :component="Fire" />
                    <n-text class="hot-text" :depth="3" v-text="item.hot" />
                  </div>
                </div>
              </n-list-item>
            </n-list>
            <n-pagination
              class="pagination"
              :page-slot="5"
              :item-count="listData.data.length"
              :page-sizes="[20]"
              :page="pageNumber"
              @update:page="changePage"
            />
          </div>
        </template>
      </Transition>
    </n-card>
  </div>
</template>

<script setup>
import Fire from "@icon-park/vue-next/es/icons/Fire";
import { mainStore } from "@/store";
import { useRouter } from "vue-router";
import { formatTime } from "@/utils/getTime";
import { getHotLists } from "@/api";
import { boardLabel, openArticle } from "@/api/boards.mjs";

const router = useRouter();
const store = mainStore();

const currentBoard = computed(() => {
  const name = router.currentRoute.value.query.type;
  const items = store.newsArr.length ? store.newsArr : store.defaultNewsArr;
  return items.find(item => item.name === name) || items.find(item => item.show);
});
const listType = computed(() => currentBoard.value?.name);
const listData = ref(null);
const loadError = ref(false);
const updateTime = computed(() => {
  const current = store.timeData?.time;
  const data = listData.value;
  if (!current || !data?.updateTime) return "";
  return (data.stale ? "缓存 · " : "") + formatTime(data.updateTime);
});
const pageNumber = computed(() => {
  const page = Number(router.currentRoute.value.query.page);
  const pages = Math.ceil((listData.value?.data.length || 1) / 20);
  return Number.isInteger(page) && page > 0 ? Math.min(page, pages) : 1;
});

let requestNumber = 0;
const loadBoard = async (refresh = false) => {
  const request = ++requestNumber;
  const item = currentBoard.value;
  listData.value = null;
  loadError.value = false;
  try {
    if (!item) throw new Error("没有可用的榜单");
    const result = await getHotLists(item.name, refresh, item.params);
    if (request === requestNumber) listData.value = result;
  } catch {
    if (request === requestNumber) loadError.value = true;
  }
};

const changeType = (type) => {
  router.push({ path: "/list", query: { type, page: 1 } });
};
const changePage = (page) => {
  router.push({ path: "/list", query: { type: listType.value, page } });
  document.querySelector(".n-back-top")?.click();
};

// Only changing the board needs a request. Pagination uses the loaded list.
watch(
  () => router.currentRoute.value.name === "list" ? listType.value : null,
  (type) => {
    if (type !== null) loadBoard();
    else requestNumber++;
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.list {
  .type {
    width: 100%;
    .tag {
      cursor: pointer;
      .logo {
        height: 22px;
        width: 22px;
        margin-left: 6px;
      }
    }
  }
  .card {
    margin-top: 20px;
    border-radius: 8px;
    .fade-enter-active,
    .fade-leave-active {
      transition: opacity 0.3s ease-in-out;
    }

    .fade-enter-from,
    .fade-leave-to {
      opacity: 0;
    }
    .loading {
      display: flex;
      align-items: center;
    }
    :deep(.n-card__content) {
      @media (max-width: 740px) {
        padding: 0 12px 12px 12px;
      }
    }
    .header {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      align-items: center;
      justify-content: space-between;
      height: 60px;
      .logo {
        display: flex;
        align-items: center;
        img {
          height: 50px;
          width: 50px;
        }
      }
      .name {
        display: flex;
        align-items: center;
        flex-direction: column;
        .title {
          font-size: 22px;
          font-weight: bold;
        }
        .subtitle {
          font-size: 14px;
        }
      }
      .data {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        font-size: 14px;
        .total {
          &::before {
            content: "共 ";
          }
          &::after {
            content: " 条 ·";
            margin-right: 6px;
          }
        }
      }
      @media (max-width: 740px) {
        display: flex;
        justify-content: flex-start;
        .logo {
          img {
            width: 32px;
            height: 32px;
          }
        }
        .name {
          margin-left: 12px;
          align-items: flex-end;
          flex-direction: row;
          .subtitle {
            margin-bottom: 3px;
            margin-left: 8px;
          }
        }
        .data {
          margin-left: auto;
        }
      }
    }
    .all {
      display: flex;
      flex-direction: column;
      align-items: center;
      .num {
        width: 24px;
        height: 24px;
        min-width: 24px;
        margin-right: 8px;
        font-size: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: var(--n-border-color);
        border-radius: 8px;
        transition: all 0.3s;
        &:hover {
          background-color: var(--n-close-color-hover);
        }
        &.one {
          background-color: #ea444d;
          color: #fff;
        }
        &.two {
          background-color: #ed702d;
          color: #fff;
        }
        &.three {
          background-color: #eead3f;
          color: #fff;
        }
      }
      .text {
        display: flex;
        flex-direction: column;
        .title {
          font-size: 16px;
          margin-bottom: 4px;
        }
        .desc {
          overflow: hidden;
          font-size: 14px;
          display: -webkit-inline-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 5;
        }
      }
      .message {
        display: flex;
        align-items: center;
        margin-top: 12px;
        .hot {
          display: flex;
          align-items: center;
          font-size: 13px;
          .hot-text {
            margin-left: 4px;
            line-height: 0;
          }
        }
      }
      .pagination {
        margin: 20px 0;
      }
      @media (max-width: 740px) {
        :deep(.n-list-item) {
          padding: 12px 10px;
          .n-list-item__prefix {
            margin-right: 12px;
          }
        }
      }
    }
  }
}
</style>
