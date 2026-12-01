import { useEffect, useState, useCallback } from 'react';
import type { BirthFormState } from '@/components/BirthForm';
import { formToBirthInfo } from '@/lib/ziwei/share';

const STORAGE_KEY = 'ziwei_history';
const MAX_ENTRIES = 10;

/** 以实际排盘输入比较历史记录；旧记录缺少字段时使用默认值规范化。 */
export function historyDedupKey(form: BirthFormState): string {
  const normalized: BirthFormState = {
    ...form,
    name: form.name || '',
    year: form.year || '',
    month: form.month || '',
    day: form.day || '',
    clockHour: form.clockHour || '8',
    clockMinute: form.clockMinute || '0',
    unknownTime: form.unknownTime ?? false,
    province: form.province || '',
    city: form.city || '',
    longitude: Number.isFinite(form.longitude) ? form.longitude : 120,
    trueSolar: form.trueSolar === true,
    gender: form.gender === 'female' ? 'female' : 'male',
  };
  const { name, ...birthInput } = formToBirthInfo(normalized);
  return JSON.stringify({
    ...birthInput,
    unknownTime: normalized.unknownTime,
    trueSolar: normalized.trueSolar,
  });
}

export interface HistoryEntry {
  id: string;
  label: string;
  form: BirthFormState;
  savedAt: number;
}

export function useHistory() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch { /* localStorage 不可用时静默失败 */ }
  }, []);

  const save = useCallback((form: BirthFormState) => {
    const label = [
      form.name,
      `${form.year}年${form.month}月${form.day}日`,
      form.city || form.province || '',
      form.gender === 'male' ? '男' : '女',
    ].filter(Boolean).join(' · ');

    const entry: HistoryEntry = {
      id: Date.now().toString(),
      label,
      form,
      savedAt: Date.now(),
    };

    setHistory(prev => {
      // 姓名可修改；时辰不详、出生地及校正后的完整排盘输入参与去重。
      const key = historyDedupKey(form);
      const deduped = prev.filter(e => historyDedupKey(e.form) !== key);
      const updated = [entry, ...deduped].slice(0, MAX_ENTRIES);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  }, []);

  const remove = useCallback((id: string) => {
    setHistory(prev => {
      const updated = prev.filter(e => e.id !== id);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  }, []);

  return { history, save, remove };
}
