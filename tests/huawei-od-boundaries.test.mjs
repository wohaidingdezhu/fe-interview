import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './huawei-od-snippets.mjs';

test('区间和计数与暴力枚举一致，包括负数和重复前缀', () => {
  const count = load(451, 'countTargetRanges');
  for (let mask = 0; mask < 81; mask++) {
    let x = mask; const nums = Array.from({ length: 4 }, () => { const v = x % 3 - 1; x = Math.floor(x / 3); return v; });
    for (let target = -2; target <= 2; target++) {
      let expected = 0;
      for (let i = 0; i < nums.length; i++) for (let j = i, sum = 0; j < nums.length; j++) { sum += nums[j]; if (sum === target) expected++; }
      assert.equal(count(nums, target), expected, `${nums} target=${target}`);
    }
  }
});

test('最小装运容量与穷举容量一致', () => {
  const solve = load(464, 'minimumCapacity');
  for (let mask = 0; mask < 81; mask++) {
    let x = mask; const weights = Array.from({ length: 4 }, () => { const v = x % 3 + 1; x = Math.floor(x / 3); return v; });
    for (let days = 1; days <= 5; days++) {
      let expected = Math.max(...weights);
      for (;; expected++) {
        let used = 1, current = 0;
        for (const weight of weights) { if (current + weight > expected) { used++; current = 0; } current += weight; }
        if (used <= days) break;
      }
      assert.equal(solve(weights, days), expected, `${weights} days=${days}`);
    }
  }
});

test('含负数的最长、最短区间及定长峰值与直接枚举一致', () => {
  const longest = load(466, 'longestAffordable');
  const shortest = load(467, 'shortestAtLeast');
  const peaks = load(468, 'windowPeaks');
  // 穷举 5 个位置的负数、零和正数，覆盖相等前缀与循环队列回绕。
  for (let mask = 0; mask < 3 ** 5; mask++) {
    const nums = Array.from({ length: 5 }, (_, i) => [-2, 0, 3][Math.floor(mask / 3 ** i) % 3]);
    const ranges = [];
    for (let i = 0; i < nums.length; i++) {
      for (let j = i, sum = 0; j < nums.length; j++) {
        sum += nums[j];
        ranges.push({ sum, length: j - i + 1 });
      }
    }
    for (const limit of [-4, 0, 1, 3, 7]) {
      const lengths = ranges.filter(r => r.sum <= limit).map(r => r.length);
      assert.equal(longest(nums, limit), Math.max(0, ...lengths), `${nums} limit=${limit}`);
    }
    for (const target of [1, 3, 4, 7]) {
      const lengths = ranges.filter(r => r.sum >= target).map(r => r.length);
      assert.equal(shortest(nums, target), lengths.length ? Math.min(...lengths) : -1, `${nums} target=${target}`);
    }
    for (let k = 1; k <= nums.length; k++) {
      const expected = nums.slice(k - 1).map((_, i) => Math.max(...nums.slice(i, i + k)));
      assert.deepEqual([...peaks(nums, k)], expected, `${nums} k=${k}`);
    }
  }
});

test('差分与扫描线按各自端点约定处理重叠、相接和同时开始的区间', () => {
  const loads = load(469, 'finalLoads');
  const peak = load(470, 'peakUsage');
  const duration = load(471, 'peakDuration');
  const intervals = [];
  for (let start = 0; start < 5; start++) {
    for (let end = start + 1; end <= 5; end++) intervals.push([start, end]);
  }
  for (const [a, b] of intervals) {
    for (const [c, d] of intervals) {
      // 时间段 [a, b) 对应从 1 开始编号的服务器 [a + 1, b]。
      const expected = Array.from({ length: 5 }, (_, t) =>
        (a <= t && t < b ? 2 : 0) + (c <= t && t < d ? 3 : 0));
      assert.deepEqual([...loads(5, [[a + 1, b, 2], [c + 1, d, 3]])], expected);
      const max = Math.max(...expected);
      const tasks = [[a, b, 2], [c, d, 3]];
      assert.deepEqual([...peak(tasks)], [max, expected.indexOf(max)]);
      assert.deepEqual([...duration(tasks)], [max, expected.filter(value => value === max).length]);
    }
  }
});

test('首次超限的二分判定与逐条模拟一致，覆盖全程合法、零增量和恰好满载', () => {
  const firstOverload = load(472, 'firstOverload');
  const instructions = [[1, 1, 1], [2, 2, 2], [1, 2, 1], [1, 2, 0]];
  for (const capacities of [[0, 0], [1, 2], [3, 1], [4, 8]]) {
    for (let mask = 0; mask < 4 ** 4; mask++) {
      const updates = Array.from({ length: 4 }, (_, i) => instructions[Math.floor(mask / 4 ** i) % 4]);
      const loads = [0, 0];
      const index = updates.findIndex(([left, right, delta]) => {
        for (let id = left; id <= right; id++) loads[id - 1] += delta;
        return loads.some((load, i) => load > capacities[i]);
      });
      assert.equal(firstOverload(capacities, updates), index + 1, JSON.stringify({ capacities, updates }));
    }
  }
});

test('树状数组与线段树逐步对照直接模拟，覆盖整段累加、局部撤销与短暂超限', () => {
  const queryChanges = load(473, 'queryChanges');
  const firstSignedOverload = load(474, 'firstSignedOverload');
  const operations = [[1, 3, 1], [2, 3, 2], [1, 1, 1], [1, 2, -1], [3, 3, -1], [1, 3, -1]];
  const capacities = [2, 3, 4];
  let checked = 0;
  for (let mask = 0; mask < operations.length ** 5; mask++) {
    const loads = [0, 0, 0], updates = [], commands = [], expected = [];
    let first = 0;
    for (let i = 0; i < 5; i++) {
      const update = operations[Math.floor(mask / operations.length ** i) % operations.length];
      const [left, right, delta] = update;
      for (let id = left; id <= right; id++) loads[id - 1] += delta;
      if (loads.some(value => value < 0)) break; // Q474 保证撤销后负载非负
      if (!first && loads.some((value, index) => value > capacities[index])) first = i + 1;
      updates.push(update);
      commands.push([1, ...update], [2, 1], [2, 2], [2, 3]);
      expected.push(...loads);
    }
    if (updates.length !== 5) continue;
    const message = JSON.stringify(updates);
    assert.deepEqual([...queryChanges(3, commands)], expected, message);
    assert.equal(firstSignedOverload(capacities, updates), first, message);
    checked++;
  }
  assert.ok(checked > 1000);
});

test('五种调度目标与枚举一致，包含临界交接、负收益、无解和并列方案', () => {
  const count = load(448, 'maxNonOverlapping');
  const schedule = load(475, 'bestSchedule');
  const capped = load(476, 'cappedReward');
  const exact = load(477, 'exactSchedule');
  const assign = load(478, 'assignMachines');
  const choices = [[0, 1, 2], [1, 2, 2], [0, 2, 4], [2, 4, 0], [1, 4, 5], [2, 3, 2], [3, 4, -1]];
  // 四个位置分别选一种任务，包含乱序、同一任务重复出现和多种方案收益相同的情况。
  for (let sample = 0; sample < choices.length ** 4; sample++) {
    const tasks = Array.from({ length: 4 }, (_, i) => choices[Math.floor(sample / choices.length ** i) % choices.length]);
    const jobs = tasks.map(([start, end, reward], i) => ({ start, end, reward, id: i + 1 }))
      .sort((a, b) => a.end - b.end || a.id - b.id);
    const rewards = Array(5).fill(0);
    const plans = Array(5).fill(null);
    let maxCount = 0, best = 0, ids = [];
    // 位掩码从小到大枚举。后处理的任务对应高位，平局保留较小掩码即优先跳过该任务。
    for (let mask = 0; mask < 16; mask++) {
      const selected = jobs.filter((_, i) => mask & (1 << i));
      if (selected.some((job, i) => i > 0 && job.start < selected[i - 1].end)) continue;
      maxCount = Math.max(maxCount, selected.length);
      const value = selected.reduce((sum, job) => sum + job.reward, 0);
      if (!plans[selected.length] || value > plans[selected.length].reward) {
        plans[selected.length] = { reward: value, ids: selected.map(job => job.id) };
      }
      for (let k = selected.length; k <= 4; k++) rewards[k] = Math.max(rewards[k], value);
      if (value > best) {
        best = value;
        ids = selected.map(job => job.id);
      }
    }
    const message = JSON.stringify(tasks);
    assert.equal(count(tasks.map(([start, end]) => [start, end])), maxCount, message);
    const plan = schedule(tasks);
    assert.equal(plan.reward, best, message);
    assert.deepEqual([...plan.ids], ids, message);
    for (let k = 0; k <= 4; k++) {
      assert.equal(capped(tasks, k), rewards[k], message + ' K=' + k);
      assert.deepEqual(structuredClone(exact(tasks, k)), plans[k], message + ' K=' + k);
    }

    // 直接按时刻统计并发数，同时验证每个活跃任务都分到了不同的机器。
    const { count: machines, machine } = assign(tasks);
    let peak = 0;
    for (let t = 0; t < 4; t++) {
      const active = jobs.filter(job => job.start <= t && t < job.end);
      peak = Math.max(peak, active.length);
      const used = active.map(job => machine[job.id - 1]);
      assert.ok(used.every(id => Number.isInteger(id) && id >= 1 && id <= machines), message);
      assert.equal(new Set(used).size, used.length, message);
    }
    assert.equal(machines, peak, message);
  }
});

test('限单后必须重新选任务，收益允许超过 32 位整数范围', () => {
  const capped = load(476, 'cappedReward');
  const tasks = [[0, 2, 3], [2, 4, 3], [0, 4, 8], [4, 6, 5], [6, 8, 4], [4, 8, 7], [0, 8, 14]];
  assert.deepEqual([0, 1, 2, 3].map(k => capped(tasks, k)), [0, 14, 15, 17]);
  const large = Array.from({ length: 5 }, (_, i) => [i, i + 1, 1_000_000_000]);
  assert.equal(capped(large, 5), 5_000_000_000);
  assert.equal(load(475, 'bestSchedule')(large).reward, 5_000_000_000);
});
