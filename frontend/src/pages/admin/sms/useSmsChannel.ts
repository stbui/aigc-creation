import { useCallback, useEffect, useState } from 'react';
import { adminNotificationsApi } from './api';
import { useToast } from './hooks';
import type { SmsStatus, SmsTestResult } from './types';

export function useSmsChannel(canInspect: boolean) {
  const toast = useToast();
  const [channel, setChannel] = useState<SmsStatus | null>(null);
  const [loading, setLoading] = useState(canInspect);
  const [error, setError] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<SmsTestResult | null>(null);
  const reload = useCallback(async () => {
    if (!canInspect) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setChannel((await adminNotificationsApi.channels()).sms);
      setError(false);
    } catch {
      setChannel(null);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [canInspect]);
  useEffect(() => {
    void reload();
  }, [reload]);
  const sendTest = async (to: string) => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await adminNotificationsApi.testSms(to);
      setTestResult(result);
      if (result.ok && result.delivered)
        toast.success('测试短信已提交', '服务商已受理，请核对手机是否收到。');
      else if (result.ok) toast.warning('测试短信已记录', '当前通道不会实际发送短信。');
      else toast.error('测试短信发送失败', result.error || '请检查短信配置后重试。');
    } catch (cause) {
      toast.error('测试短信发送失败', cause instanceof Error ? cause.message : '请稍后重试。');
    } finally {
      setTesting(false);
    }
  };
  return { channel, loading, error, testing, testResult, reload, sendTest };
}
