import { useSearchParams } from 'react-router-dom';

import {
  ActionButton,
  AdminPage,
  AdminTabs,
  EmptyState,
  ListError,
  PageSkeleton,
  RefreshButton,
  SaveBar,
  SkeletonPanel,
  SkeletonTabs,
  StaleError,
  TabsContent,
  ToneBadge,
} from './components';
import { SETTING_SECTIONS, SETTINGS_TABS } from './constants';
import { useAdmin } from './hooks';
import { SettingsSaveDialog } from './SettingsSaveDialog';
import { SettingsSection } from './SettingsSection';
import { SettingsSecuritySection } from './SettingsSecuritySection';
import { useSettingsDraft } from './useSettingsDraft';

/**
 * 系统设置：按职责切换页签。
 *
 * 运行时分区（产品品牌、模型运行、冻结积分退回、图片上传限制、自动备份周期）与一段只读的安全说明
 * 分别放进页签，避免设置项较多时首屏堆叠过长。草稿仍由同一个模型持有，切换页签不会丢失未保存修改。
 *
 * 旧页签深链（`/admin/settings/generate` 等）在后台路由里重定向到本页，见 `layout.tsx`。
 *
 * 页面只做守卫与板块组合：取数、草稿、变更摘要与保存全部落在 `useSettingsDraft`；
 * 生效时机不在页面右侧单列，改由保存确认逐项给出（`utils.effectForSetting`）。
 */
export function AdminSettingsPage() {
  const { can } = useAdmin();
  const editable = can('setting.write');
  const model = useSettingsDraft();
  const { settings, loading, error, reload } = model;
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab = SETTINGS_TABS.some((tab) => tab.value === rawTab)
    ? (rawTab as (typeof SETTINGS_TABS)[number]['value'])
    : 'brand';

  const changeTab = (next: string) => {
    if (!SETTINGS_TABS.some((tab) => tab.value === next)) return;
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        if (next === 'brand') params.delete('tab');
        else params.set('tab', next);
        return params;
      },
      { replace: true },
    );
  };

  const description = editable
    ? '产品品牌、冻结积分退回、图片上传限制与自动备份。修改统一保存，生效时机在确认时逐项说明。'
    : '当前账号无 setting.write 权限，仅可查看。';

  if (loading && !settings) {
    return (
      <PageSkeleton
        title="系统设置"
        description={description}
        body={
          <div className="flex flex-col gap-4">
            <SkeletonTabs count={SETTINGS_TABS.length} />
            <SkeletonPanel rows={6} narrow className="mb-0" />
          </div>
        }
      />
    );
  }
  if (error && !settings) return <ListError error={error} onRetry={() => void reload()} />;
  if (!settings) return <EmptyState title="暂无配置项" />;

  return (
    <AdminPage
      title="系统设置"
      description={description}
      actions={
        <>
          <RefreshButton loading={loading} onRefresh={() => void reload()} />
          {editable ? (
            model.dirtyCount > 0 ? (
              <ToneBadge tone="warn">{model.dirtyCount} 项待保存</ToneBadge>
            ) : null
          ) : (
            <ToneBadge tone="neutral">只读</ToneBadge>
          )}
        </>
      }
    >
      {error && <StaleError error={error} onRetry={() => void reload()} />}

      <AdminTabs
        value={activeTab}
        onValueChange={changeTab}
        items={SETTINGS_TABS}
        ariaLabel="系统设置分区"
      >
        {SETTING_SECTIONS.map((section) => (
          <TabsContent key={section.key} value={section.key} className="m-0">
            <SettingsSection
              section={section}
              group={model.visibleGroups.find((group) => group.key === section.key)}
              model={model}
              editable={editable}
            />
          </TabsContent>
        ))}
        <TabsContent value="security" className="m-0">
          <SettingsSecuritySection />
        </TabsContent>
      </AdminTabs>

      {editable && model.dirtyCount > 0 && (
        <SaveBar narrow>
          <span className="min-w-0 flex-1 text-xs text-muted-foreground">
            共 {model.dirtyCount} 项变更待保存
            {model.clears.size > 0 ? `，其中 ${model.clears.size} 项恢复默认` : ''}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <ActionButton variant="secondary" disabled={model.busy} onClick={model.discardChanges}>
              放弃变更
            </ActionButton>
            <ActionButton disabled={model.busy} onClick={model.openConfirm}>
              保存变更
            </ActionButton>
          </div>
        </SaveBar>
      )}

      <SettingsSaveDialog model={model} />
    </AdminPage>
  );
}
