import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { AdminPage, ActionButton, Button, Notice, Panel, RefreshButton, StaleError } from './components';
import { useAdmin } from './hooks';
import { PluginStats } from './PluginStats';
import { CatalogTable } from './CatalogTable';
import { ListView } from './ListView';
import { ShowView } from './ShowView';
import {
  InstallPluginConfirm,
  TogglePluginConfirm,
  UninstallPluginConfirm,
} from './PluginActionDialogs';
import { useList } from './useList';
import { usePluginActions } from './usePluginActions';
import type { PluginView } from './types';

/**
 * 插件（`/admin/plugins`）。
 *
 * 插件是**协议来源**：启停会立即重注册协议，渠道模型可选的协议列表随之变化。
 * 关掉一个插件不一定立刻坏 —— 已有渠道模型仍引用该协议 id，只是发起调用时
 * 找不到注册表实现而失败（任务按 42201 失败并退款）。所以停用前要看
 * 「协议生效数」与使用该协议的模型数。
 *
 * 插件有两种来源（`origin`）：
 *   · `builtin` —— 随代码入库，只能启停、不能卸载；
 *   · `installed` —— 后台上传的 zip，落在独立安装目录，可卸载。
 * 卸载会被后端拒绝（40909）当仍有渠道模型引用它的协议 —— 页面先把
 * 「可能被拒绝」说清楚，而不是让用户点完再看报错。
 *
 * 服务商目录（下半页）是插件包的上游清单：配置了 `MODEL_PROVIDER_CATALOG_URL`
 * 才可用，未配置时展示空态与原因，不伪造一份假目录。
 *
 * ## 模块划分
 *
 * 取数在 `useList`（插件清单 + 服务商目录两路资源），写操作在
 * `usePluginActions`（启停 / 校验 / 安装 / 卸载 / 目录拉取 —— 都是改协议
 * 注册表状态的领域动作，保留领域名、不套 CRUD 名，且共用一把 `useRef` 互斥锁）。
 * 插件清单与详情各自成板块视图（`ListView` / `ShowView`）。
 */
export function AdminPluginsPage() {
  const { can } = useAdmin();
  const writable = can('plugin.write');

  const list = useList();
  const actions = usePluginActions({
    reload: list.reload,
    reloadCatalog: list.catalog.reload,
  });

  const [detail, setDetail] = useState<PluginView | null>(null);
  const [toggleTarget, setToggleTarget] = useState<PluginView | null>(null);
  const [installTarget, setInstallTarget] = useState<File | null>(null);
  const [uninstallTarget, setUninstallTarget] = useState<PluginView | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const confirmToggle = async () => {
    if (!toggleTarget) return;
    if (await actions.toggle(toggleTarget)) setToggleTarget(null);
  };

  const confirmInstall = async () => {
    if (!installTarget) return;
    if (await actions.install(installTarget)) setInstallTarget(null);
  };

  const confirmUninstall = async () => {
    if (!uninstallTarget) return;
    if (await actions.uninstall(uninstallTarget)) setUninstallTarget(null);
  };

  return (
    <AdminPage
      title="插件"
      description="插件的启停会立即重注册协议；渠道模型可选的协议列表就是注册表的投影。"
      actions={
        <>
          {can('channel.read') && (
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/channels">模型商品</Link>
            </Button>
          )}
          {(can('capability.read') || can('logical_model.read')) && (
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/capabilities">能力与模型</Link>
            </Button>
          )}
          {/*
            文件选择框隐藏在外壳后面：上传动作必须由按钮触发，否则页头会出现
            一个突兀的浏览器控件。`data-testid` 是安装流程的 e2e 锚点。
          */}
          <input
            ref={fileInput}
            type="file"
            accept=".zip,application/zip"
            className="hidden"
            data-testid="admin-plugin-file"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              // 同一文件连续选择两次时清空，否则第二次不会触发 change
              event.target.value = '';
              if (!file) return;
              setInstallTarget(file);
            }}
          />
          <ActionButton
            variant="secondary"
            size="sm"
            icon={Upload}
            disabled={!writable}
            onClick={() => fileInput.current?.click()}
          >
            上传安装
          </ActionButton>
        </>
      }
    >
      <PluginStats summary={list.summary} unavailableCount={list.unavailableCount} />

      <ListView
        items={list.items}
        loading={list.loading}
        error={list.error}
        writable={writable}
        busy={actions.busy}
        onDetail={setDetail}
        onVerify={(row) => void actions.verify(row)}
        onToggle={setToggleTarget}
        onUninstall={setUninstallTarget}
        onRetry={() => void list.reload()}
      />

      <Panel
        title="服务商目录"
        note="插件包的上游清单。安装会下载包并走与上传安装同一套校验，成功后立即注册协议。"
        extra={
          <RefreshButton
            label="重新拉取"
            loadingLabel="拉取中…"
            loading={actions.busy === 'catalog:refresh'}
            disabled={!writable}
            onRefresh={() => void actions.refreshCatalog()}
          />
        }
      >
        {list.catalog.data && !list.catalog.data.configured ? (
          <Notice tone="warn" title="服务商目录未配置">
            {list.catalog.data.reason ||
              '配置 MODEL_PROVIDER_CATALOG_URL 后才会出现可安装的厂商插件。'}
          </Notice>
        ) : (
          <>
            {list.catalog.error && (
              <StaleError error={list.catalog.error} onRetry={() => void list.catalog.reload()} />
            )}
            <CatalogTable
              items={list.catalogItems}
              loading={list.catalog.loading}
              error={list.catalog.error}
              writable={writable}
              busy={actions.busy}
              onVerify={(entry) => void actions.verifyCatalogEntry(entry)}
              onInstall={(entry) => void actions.installCatalogEntry(entry)}
              onRetry={() => void list.catalog.reload()}
            />
          </>
        )}
      </Panel>

      <ShowView plugin={detail} onClose={() => setDetail(null)} />

      <TogglePluginConfirm
        target={toggleTarget}
        loading={actions.busy !== null}
        onCancel={() => setToggleTarget(null)}
        onConfirm={() => void confirmToggle()}
      />

      <InstallPluginConfirm
        file={installTarget}
        loading={actions.busy === 'install'}
        onCancel={() => setInstallTarget(null)}
        onConfirm={() => void confirmInstall()}
      />

      <UninstallPluginConfirm
        target={uninstallTarget}
        loading={actions.busy === uninstallTarget?.id}
        onCancel={() => setUninstallTarget(null)}
        onConfirm={() => void confirmUninstall()}
      />
    </AdminPage>
  );
}