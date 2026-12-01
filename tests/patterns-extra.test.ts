import test from 'node:test';
import assert from 'node:assert/strict';
import { detectPatterns } from '../lib/ziwei/patterns';
import type { Palace, Star, ZiweiChart } from '../lib/ziwei/types';

const PALACE_NAMES = [
  '命宫', '兄弟宫', '夫妻宫', '子女宫', '财帛宫', '疾厄宫',
  '迁移宫', '交友宫', '官禄宫', '田宅宫', '福德宫', '父母宫',
];

function makeChart(mingBranch: number, starsByBranch: Record<number, Star[]>): ZiweiChart {
  const palaces: Palace[] = Array.from({ length: 12 }, (_, branch) => ({
    branch,
    stem: 0,
    name: PALACE_NAMES[(mingBranch - branch + 12) % 12],
    stars: starsByBranch[branch] ?? [],
  }));
  return {
    birthInfo: { year: 2000, month: 1, day: 1, hour: 0, gender: 'male' },
    lunarInfo: {
      lunarYear: 2000, lunarMonth: 1, lunarDay: 1,
      yearStem: 0, yearBranch: 0, isLeapMonth: false,
    },
    mingGongBranch: mingBranch,
    shenGongBranch: mingBranch,
    wuxingJu: 2,
    wuxingJuName: '水二局',
    ziweiPos: 0,
    palaces,
    daXians: [],
    currentAge: 1,
    currentDaXianIndex: 0,
  };
}

const major = (name: string, brightness?: Star['brightness']): Star =>
  ({ name, type: 'major', brightness });
const support = (name: string, type: Star['type'] = 'lucky'): Star =>
  ({ name, type });

function hit(chart: ZiweiChart, name: string) {
  return detectPatterns(chart).find(p => p.name === name);
}

// ── 紫府朝垣 ───────────────────────────────────────────────
test('紫府朝垣：紫微天府同宫守命成立', () => {
  const chart = makeChart(2, { [2]: [major('紫微'), major('天府')] });
  const pattern = hit(chart, '紫府朝垣');
  assert.ok(pattern);
  assert.deepEqual(pattern.palaces, ['命宫']);
});

test('紫府朝垣：紫微在迁移、天府在官禄，同会命宫三方四正成立', () => {
  const chart = makeChart(2, {
    [2]: [],
    [8]: [major('紫微')],   // 迁移宫
    [6]: [major('天府')],   // 官禄宫
  });
  const pattern = hit(chart, '紫府朝垣');
  assert.ok(pattern);
});

test('紫府朝垣：只有天府在三方四正、紫微不在时不成立', () => {
  const chart = makeChart(2, {
    [6]: [major('天府')],   // 官禄宫
    [5]: [major('紫微')],   // 不在命、财、官、迁
  });
  assert.equal(hit(chart, '紫府朝垣'), undefined);
});

// ── 马头带箭 ───────────────────────────────────────────────
test('马头带箭：擎羊守午宫命宫成立', () => {
  const chart = makeChart(6, { [6]: [support('擎羊', 'sha')] });
  const pattern = hit(chart, '马头带箭');
  assert.ok(pattern);
  assert.deepEqual(pattern.palaces, ['命宫']);
});

test('马头带箭：擎羊在午但不在命宫不成立', () => {
  const chart = makeChart(5, { [6]: [support('擎羊', 'sha')] });
  assert.equal(hit(chart, '马头带箭'), undefined);
});

test('马头带箭：命宫在午但无擎羊不成立', () => {
  const chart = makeChart(6, { [6]: [major('紫微')] });
  assert.equal(hit(chart, '马头带箭'), undefined);
});

// ── 禄马交驰 ───────────────────────────────────────────────
test('禄马交驰：禄存与天马同宫成立', () => {
  const chart = makeChart(0, { [4]: [support('禄存'), support('天马')] });
  const pattern = hit(chart, '禄马交驰');
  assert.ok(pattern);
  assert.deepEqual(pattern.palaces, ['官禄宫']);
});

test('禄马交驰：禄存与天马分居对宫成立', () => {
  const chart = makeChart(0, {
    [2]: [support('禄存')],
    [8]: [support('天马')],
  });
  assert.ok(hit(chart, '禄马交驰'));
});

test('禄马交驰：禄存与天马仅三合相会、不同宫不对宫时不成立', () => {
  const chart = makeChart(0, {
    [2]: [support('禄存')],
    [6]: [support('天马')],
  });
  assert.equal(hit(chart, '禄马交驰'), undefined);
});

// ── 刑囚夹印 ───────────────────────────────────────────────
test('刑囚夹印：廉贞、擎羊分夹天相成立', () => {
  const chart = makeChart(4, {
    [3]: [major('廉贞')],
    [4]: [major('天相')],
    [5]: [support('擎羊', 'sha')],
  });
  const pattern = hit(chart, '刑囚夹印');
  assert.ok(pattern);
  assert.deepEqual(pattern.palaces, ['兄弟宫', '命宫', '父母宫']);
});

test('刑囚夹印：廉贞与天相同宫、擎羊不在另一侧时不成立', () => {
  const chart = makeChart(4, {
    [4]: [major('廉贞'), major('天相')],
    [5]: [support('擎羊', 'sha')],
  });
  assert.equal(hit(chart, '刑囚夹印'), undefined);
});

test('刑囚夹印：廉贞、擎羊分夹但中间不是天相时不成立', () => {
  const chart = makeChart(4, {
    [3]: [major('廉贞')],
    [4]: [major('巨门')],
    [5]: [support('擎羊', 'sha')],
  });
  assert.equal(hit(chart, '刑囚夹印'), undefined);
});

// ── 日月并明 ───────────────────────────────────────────────
test('日月并明：太阳在命宫、太阴在迁移且均庙旺成立', () => {
  const chart = makeChart(2, {
    [2]: [major('太阳', 'bright')],
    [8]: [major('太阴', 'bright')],
  });
  const pattern = hit(chart, '日月并明');
  assert.ok(pattern);
});

test('日月并明：日月同宫于财帛且均庙旺成立', () => {
  const chart = makeChart(2, {
    [6]: [major('太阳', 'bright'), major('太阴', 'bright')],
  });
  assert.ok(hit(chart, '日月并明'));
});

test('日月并明：日月虽在三方四正，但太阴不庙旺时不成立', () => {
  const chart = makeChart(2, {
    [2]: [major('太阳', 'bright')],
    [8]: [major('太阴', 'dim')],
  });
  assert.equal(hit(chart, '日月并明'), undefined);
});

test('日月并明：日月均庙旺但不在命宫三方四正时不成立', () => {
  const chart = makeChart(2, {
    [3]: [major('太阳', 'bright')],
    [5]: [major('太阴', 'bright')],
  });
  assert.equal(hit(chart, '日月并明'), undefined);
});
