import { useState } from 'react';
import { AdminTabs, Panel, TabsContent } from './components';
import { StorageAddressRules } from './StorageAddressRules';
import { StorageReadinessContent } from './StorageReadinessContent';
import { StorageVendorMatrix } from './StorageVendorMatrix';
import type { AdminStorageStatus, StorageBackendRow } from './types';

/**
 * 第三层级：配置参考。
 *
 * 云端接入、地址规则与厂商差异都属于「查资料」而非日常操作，收进页签，
 * 避免与当前线路和容量区形成同权重的长列表。
 */
export function StorageReference({ status, cloudRow }: {
  status: AdminStorageStatus;
  cloudRow: StorageBackendRow | undefined;
}) {
  const [tab, setTab] = useState('cloud');

  return (
    <Panel
      title="配置参考"
      note="云端接入、地址生成与厂商差异；仅供查阅，不改动当前线路。"
      className="mb-0"
    >
      <AdminTabs
        value={tab}
        onValueChange={setTab}
        ariaLabel="配置参考"
        items={[
          { value: 'cloud', label: '云端启用' },
          { value: 'address', label: '地址规则' },
          { value: 'vendors', label: '厂商差异' },
        ]}
      >
        <TabsContent value="cloud">
          <StorageReadinessContent row={cloudRow} />
        </TabsContent>
        <TabsContent value="address">
          <StorageAddressRules status={status} />
        </TabsContent>
        <TabsContent value="vendors">
          <StorageVendorMatrix />
        </TabsContent>
      </AdminTabs>
    </Panel>
  );
}
