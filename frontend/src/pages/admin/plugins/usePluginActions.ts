import { useRef, useState } from 'react';
import { adminPluginsApi, adminProviderCatalogApi } from './api';
import { useToast } from './hooks';
import type { PluginView, ProviderCatalogEntry } from './types';

interface UsePluginActionsOptions {
  /** 插件清单刷新（`useList().reload`）；写成功后静默刷新，不闪加载态 */
  reload: (opts?: { silent?: boolean }) => Promise<void>;
  /** 服务商目录刷新（`useList().catalog.reload`） */
  reloadCatalog: (opts?: { silent?: boolean }) => Promise<void>;
}

/**
 * 插件的写操作（领域动作，不套 CRUD 名）。
 *
 * 启停 / 校验 / 安装 / 卸载 / 服务商目录拉取与安装都是「改协议注册表状态」而非
 * 改字段，故保留领域名。它们共用一把 `useRef` 互斥锁：同一时刻只允许一笔在飞，
 * 连点或跨动作不会并发落库（`busy` 既是锁标记，也是给按钮用的「哪个目标在忙」
 * 标识 —— 安装 / 目录拉取用常量键，其余用插件 id）。
 *
 * `busy` 为 `string | null`：行内按钮据此只禁用到正在处理的那一行，而不是整表。
 */
export function usePluginActions({ reload, reloadCatalog }: UsePluginActionsOptions) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const lock = useRef(false);

  /** 单笔执行器：置忙、调用、toast、刷新、释放都收在这里，各动作只写业务部分。
   *  返回是否成功，供确认弹框决定「成功才关」还是「失败留在原地可重试」。 */
  const run = async (
    key: string,
    task: () => Promise<void>,
    fallbackMessage: string,
  ): Promise<boolean> => {
    if (lock.current) return false;
    lock.current = true;
    setBusy(key);
    try {
      await task();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : fallbackMessage);
      return false;
    } finally {
      lock.current = false;
      setBusy(null);
    }
  };

  const toggle = (target: PluginView) =>
    run(
      target.id,
      async () => {
        const next = await adminPluginsApi.setEnabled(target.id, !target.enabled);
        toast.success(
          `插件「${next.name}」已${next.enabled ? '启用' : '停用'}，协议注册表已刷新（当前生效 ${next.activeProtocols} 个协议）`,
        );
        await reload({ silent: true });
      },
      '操作失败',
    );

  const verify = (plugin: PluginView) =>
    run(
      plugin.id,
      async () => {
        /*
         * 校验接口返回的是校验结果本身（不是插件视图）。旧代码读 `next.verify`
         * 永远拿到 undefined，页面一律提示「未通过：未知原因」—— 这里直接用结果。
         */
        const result = await adminPluginsApi.verify(plugin.id);
        if (result.ok) toast.success(`「${plugin.name}」契约校验通过`);
        else toast.error(`「${plugin.name}」契约校验未通过：${result.reason || '未知原因'}`);
        await reload({ silent: true });
      },
      '校验失败',
    );

  const install = (file: File) =>
    run(
      'install',
      async () => {
        const next = await adminPluginsApi.install(file);
        toast.success(`插件「${next.name}」已安装（v${next.version}，默认启用）`);
        await reload({ silent: true });
        await reloadCatalog({ silent: true });
      },
      '安装失败',
    );

  const uninstall = (target: PluginView) =>
    run(
      target.id,
      async () => {
        await adminPluginsApi.uninstall(target.id);
        toast.success(`插件「${target.name}」已卸载，协议注册表已刷新`);
        await reload({ silent: true });
      },
      '卸载失败',
    );

  const refreshCatalog = async () => {
    await run(
      'catalog:refresh',
      async () => {
        const next = await adminProviderCatalogApi.refresh();
        toast.success(`服务商目录已更新：${next.items.length} 个条目`);
        await reloadCatalog({ silent: true });
      },
      '拉取目录失败',
    );
  };

  const verifyCatalogEntry = async (entry: ProviderCatalogEntry) => {
    await run(
      `catalog:${entry.id}`,
      async () => {
        const result = await adminProviderCatalogApi.verify(entry.id);
        if (result.ok) toast.success(`「${entry.name}」字段校验通过`);
        else toast.error(`「${entry.name}」字段校验未通过：${result.reason || '未知原因'}`);
      },
      '校验失败',
    );
  };

  const installCatalogEntry = async (entry: ProviderCatalogEntry) => {
    await run(
      `catalog:${entry.id}`,
      async () => {
        const next = await adminProviderCatalogApi.install(entry.id);
        toast.success(`插件「${next.name}」已从服务商目录安装（v${next.version}）`);
        await reload({ silent: true });
        await reloadCatalog({ silent: true });
      },
      '安装失败',
    );
  };

  return {
    busy,
    toggle,
    verify,
    install,
    uninstall,
    refreshCatalog,
    verifyCatalogEntry,
    installCatalogEntry,
  };
}