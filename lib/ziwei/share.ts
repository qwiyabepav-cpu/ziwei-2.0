import type { BirthFormState } from '@/components/BirthForm';
import type { BirthInfo } from './types';

export interface SolarBirthTime {
  year: number;
  month: number;
  day: number;
  hour: number;
}

/**
 * 将北京时间按经度差校正为地方平太阳时，并返回完整公历日期与时辰支 (0-11)。
 * 仅计算经度均时差，不含 equation of time（真太阳时均时差），因此不是精确真太阳时。
 * 使用 UTC 日期运算，避免运行环境时区影响跨日、跨月和跨年结果。
 */
export function calcSolarBirthTime(
  year: number,
  month: number,
  day: number,
  clockHour: number,
  clockMinute: number,
  longitude: number,
): SolarBirthTime {
  const clockMins = clockHour * 60 + clockMinute;
  const offset = (longitude - 120) * 4;
  const totalMins = clockMins + offset;
  const dayOffset = Math.floor(totalMins / 1440);
  const solar = ((totalMins % 1440) + 1440) % 1440;
  const date = new Date(Date.UTC(year, month - 1, day + dayOffset));

  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: solar >= 1380 || solar < 60 ? 0 : Math.floor((solar - 60) / 120) + 1,
  };
}

/** BirthFormState → BirthInfo（公历日期随经度校正同步跨日） */
export function formToBirthInfo(form: BirthFormState): BirthInfo {
  const y = parseInt(form.year) || 0;
  const m = parseInt(form.month) || 0;
  const d = parseInt(form.day) || 0;
  // 未选择出生地时沿用原行为：使用东经 120°，不作经度校正。
  const longitude = form.province ? form.longitude : 120;
  const corrected = form.unknownTime
    ? { year: y, month: m, day: d, hour: 0 }
    : calcSolarBirthTime(
        y, m, d,
        parseInt(form.clockHour) || 0,
        parseInt(form.clockMinute) || 0,
        longitude,
      );
  return {
    year: corrected.year,
    month: corrected.month,
    day: corrected.day,
    hour: corrected.hour,
    gender: form.gender,
    name: form.name || undefined,
    province: form.province || undefined,
    city: form.city || undefined,
    longitude: form.province ? form.longitude : undefined,
  };
}

/** BirthFormState → URLSearchParams（用于分享链接） */
export function formToSearchParams(form: BirthFormState): URLSearchParams {
  const p = new URLSearchParams();
  if (form.name) p.set('n', form.name);
  p.set('y', form.year);
  p.set('m', form.month);
  p.set('d', form.day);
  if (form.unknownTime) {
    p.set('u', '1');
  } else {
    p.set('h', form.clockHour);
    p.set('mi', form.clockMinute);
  }
  if (form.province) p.set('p', form.province);
  if (form.city) p.set('c', form.city);
  if (form.longitude && form.longitude !== 120) p.set('lo', String(form.longitude));
  p.set('g', form.gender === 'male' ? 'm' : 'f');
  return p;
}

/** URLSearchParams → Partial<BirthFormState>，不完整时返回 null */
export function searchParamsToForm(params: URLSearchParams): Partial<BirthFormState> | null {
  const year = params.get('y');
  const month = params.get('m');
  const day = params.get('d');
  if (!year || !month || !day) return null;
  return {
    name: params.get('n') || '',
    year,
    month,
    day,
    unknownTime: params.get('u') === '1',
    clockHour: params.get('h') || '8',
    clockMinute: params.get('mi') || '0',
    province: params.get('p') || '',
    city: params.get('c') || '',
    longitude: parseFloat(params.get('lo') || '120'),
    gender: params.get('g') === 'f' ? 'female' : 'male',
  };
}
