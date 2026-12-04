---
id: "interview-huawei-od"
title: "华为 OD 机试：备考路线与算法练习"
category: "华为 OD 机试"
description: "从输入输出到排序、滑动窗口、前缀和、搜索、贪心和动态规划，循序准备机试。"
kind: "手写题解"
tags: ["华为OD", "机试", "JavaScript", "算法"]
aliases: ["华为 OD", "OD机考", "机试准备", "ACM输入输出"]
related: ["interview-coding"]
addedAt: "2026-12-03"
updatedAt: "2026-12-04"
reviewedAt: "2026-12-04"
order: 125
status: published
quality: complete
sources: ["https://www.algomooc.com/exams", "https://www.algomooc.com/paths/huawei-od-sprint", "https://nodejs.org/api/fs.html#fsreadfilesyncpath-options"]
technologyVersion: "JavaScript、Go、Java、Python、C 与 C++ 入门示例；具体语言版本及输入格式以实际平台为准"
---

## Q439｜华为 OD 机试应该怎样准备和使用模拟卷？

**先了解材料**：[AlgoMooc 模拟考](https://www.algomooc.com/exams)是第三方平台，不是华为官方考试公告。页面列有多套历史模拟卷；查看时，近期多数 OD 模拟卷标为 3 题、150 分钟，也存在其他题数和时长。题目、语言、时间、分值与考试规则可能变化，实际以招聘方通知及考试系统为准。

**学习顺序**：① 先练标准输入输出、字符串解析和数组排序；② 按字符串与模拟、哈希、双指针及滑动窗口、前缀和、搜索、贪心、动态规划、图和堆分类练习；③ 做限时整卷，提交后复盘读题、边界和复杂度。参考平台的[OD 专项路径](https://www.algomooc.com/paths/huawei-od-sprint)，其中是经典题训练路线，不能当作当前真题或命中率保证。

**建议练法**：第一周每天选一个专题，先自己写 20 分钟，再看思路并独立重写；第二周混合练题，记录读错题意、漏边界、超时及输入格式错误；临近考试再按所用平台的实际时长做整卷。每题记录题目链接、解法、不变量、复杂度和一组自己构造的反例。以下题目是独立编写的能力训练，不是对该站试卷的复制，也不保证考试出现。

**练习入口**：在原站打开模拟卷查看题目，先自行完成再分析。查看到的某套模拟卷有近邻排序、装载及流水线调度等方向；题面与权限以原站为准，在线提交可能需要登录。

---

## Q440｜机试中的标准输入输出如何处理？

**场景**：输入第一行是整数 `n`，第二行是 `n` 个整数，输出这些整数之和。例如输入 `3` 换行 `2 -1 4`，输出 `5`。题目保证恰好有 `n` 个安全整数，且总和仍是安全整数。

Node.js 环境下可从标准输入读取全文，以空白字符切分；输出只打印结果。实际考试可能提供函数模板，或对每行、逗号和多组数据有不同约定，不能机械套用。

本站练习区使用浏览器而非 Node.js，不能运行下面的 `require` 和 `fs`。可把输入填在练习区的输入框，在浏览器代码中用 `stdin.trim().split(/\s+/)` 读取，再用 `console.log` 查看结果；参加机试时按平台要求改回对应的输入输出方式。

```js
const fs = require('node:fs');
// 一次读取标准输入；先判断空输入，避免将空字符串误当作数字 0。
const input = fs.readFileSync(0, 'utf8').trim();
if (input) {
  const values = input.split(/\s+/).map(Number);
  const n = values[0];
  const sum = values.slice(1, n + 1).reduce((a, b) => a + b, 0);
  console.log(sum);
}
```

**本站浏览器练习版**：选择 JavaScript，把下面代码粘贴到编辑器，在输入框填入示例，点击运行。这里的 `stdin` 是练习区提供的文本，不是 Node.js 的 `fs`。

```js
const text = stdin.trim();
if (text) {
  // 按空白拆分，首个数字是后续数据的数量。
  const [n, ...numbers] = text.split(/\s+/).map(Number);
  const sum = numbers.slice(0, n).reduce((total, value) => total + value, 0);
  console.log(sum);
}
```

**Go 版本**：从标准输入逐个读取数字；此示例假设数据及结果在 `int64` 范围内。

```go
package main

import (
    "bufio"
    "fmt"
    "os"
)

func main() {
    in := bufio.NewReader(os.Stdin)
    var n int
    if _, err := fmt.Fscan(in, &n); err != nil {
        return // 没有输入时直接结束
    }
    var sum int64
    for i := 0; i < n; i++ {
        var value int64
        fmt.Fscan(in, &value)
        sum += value
    }
    fmt.Println(sum)
}
```

**Java 版本**：`Scanner` 便于入门，默认按空白分隔；输入规模较大时需考虑更快的输入方式。

```java
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        if (!in.hasNextInt()) return;
        int n = in.nextInt();
        long sum = 0;
        for (int i = 0; i < n; i++) {
            // long 避免使用 int 累加时过早溢出。
            sum += in.nextLong();
        }
        System.out.println(sum);
    }
}
```

**Python 版本**：一次读取输入；`int` 可以表示任意精度整数，但这里仍遵循题目约定的输入范围。

```python
import sys

tokens = sys.stdin.buffer.read().split()
if tokens:
    n = int(tokens[0])
    # 切片取出题目约定的 n 个数字。
    print(sum(map(int, tokens[1:n + 1])))
```

**C 版本**：`scanf` 的 `%lld` 与 `long long` 配套使用；数据和结果需在该类型范围内。

```c
#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long value;
        scanf("%lld", &value);
        sum += value;
    }
    printf("%lld\n", sum);
    return 0;
}
```

**C++ 版本**：以流读取并输出，关闭同步以减少大输入下的开销；数据和结果需在 `long long` 范围内。

```cpp
#include <iostream>

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);
    int n;
    if (!(std::cin >> n)) return 0;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long value;
        std::cin >> value;
        sum += value;
    }
    std::cout << sum << '\n';
    return 0;
}
```

**易错点**：`trim()` 后空输入需单独判断；数字排序要传比较函数；若题目要求大于 `Number.MAX_SAFE_INTEGER` 的精确整数，应使用 `BigInt`，并按要求转换输出。不要额外输出调试信息。

---

## Q441｜多个排序条件相同时如何稳定得到前 K 项？

**原创练习**：给若干任务，每项有整数 `id`、`score`。先按分数从大到小，再按编号从小到大，返回前 `k` 个编号。约定编号唯一、`0 ≤ k ≤ n`，不修改输入。

```js
function topTasks(tasks, k) {
  // 复制数组后排序，避免改变调用方传入的顺序。
  return [...tasks]
    .sort((a, b) => b.score - a.score || a.id - b.id)
    .slice(0, k)
    .map(task => task.id);
}
```

例如 `[{id: 3, score: 8}, {id: 1, score: 8}, {id: 2, score: 9}]`，`k = 2` 返回 `[2, 1]`。时间复杂度通常按 O(n log n) 估算，额外空间 O(n)。检查同分、负分、`k = 0` 和 `k = n`。遇到距离排序时，可以比较距离平方，但需根据输入范围确认平方和不会超出安全整数。

---

## Q442｜连续区间问题什么时候用滑动窗口？

**原创练习**：给定非负整数数组和非负目标 `limit`，求元素和不超过 `limit` 的最长连续子数组长度；无合法非空子数组时返回 0。

```js
function longestWithinLimit(nums, limit) {
  let left = 0, sum = 0, best = 0;
  for (let right = 0; right < nums.length; right++) {
    sum += nums[right];
    // 数组元素非负：窗口超限时，移动左端直到重新满足条件。
    while (left <= right && sum > limit) sum -= nums[left++];
    best = Math.max(best, right - left + 1);
  }
  return best;
}
```

例如 `[2, 1, 0, 3]`、`limit = 3` 返回 `3`。非负数保证扩大窗口不会让和变小，左端右移不会让和增大；左右指针各最多移动 n 次，时间 O(n)、额外空间 O(1)。**追问**：如果允许负数还能直接用吗？不能，例如 `[4, -2]`、限制为 3，整段合法，但算法会过早丢掉 4。

---

## Q443｜多次区间求和怎样减少重复计算？

**原创练习**：对整数数组预处理，回答多次闭区间 `[left, right]` 的和，保证下标有效且结果在安全整数范围内。

```js
function makeRangeSum(nums) {
  // prefix[i] 表示前 i 项之和，前置 0 简化从下标 0 开始的查询。
  const prefix = [0];
  for (const value of nums) prefix.push(prefix[prefix.length - 1] + value);
  return (left, right) => prefix[right + 1] - prefix[left];
}
```

例如数组 `[3, -1, 4, 2]`，查询 `[1, 3]` 得到 `5`。`prefix[i]` 表示前 `i` 个数之和，左闭右闭区间要用 `prefix[right + 1] - prefix[left]`。预处理时间及空间 O(n)，单次查询 O(1)；如果数组经常修改，静态前缀和要重建，可根据需求考虑树状数组等结构。

---

## Q444｜网格最短路径如何用 BFS 求解？

**原创练习**：矩形网格中 `0` 可通过、`1` 为障碍，只能上下左右移动，求左上到右下最少步数；无路、空网格或起终点被阻挡返回 `-1`。每一步代价均为 1。

```js
function shortestGridPath(grid) {
  const rows = grid.length, cols = grid[0]?.length ?? 0;
  if (!rows || !cols || grid[0][0] || grid[rows - 1][cols - 1]) return -1;
  // 入队时标记，避免同一个格子被重复加入队列。
  const queue = [[0, 0, 0]], seen = new Set(['0,0']);
  for (let head = 0; head < queue.length; head++) {
    const [row, col, distance] = queue[head];
    if (row === rows - 1 && col === cols - 1) return distance;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const r = row + dr, c = col + dc, key = `${r},${c}`;
      if (r >= 0 && r < rows && c >= 0 && c < cols && grid[r][c] === 0 && !seen.has(key)) {
        seen.add(key);
        queue.push([r, c, distance + 1]);
      }
    }
  }
  return -1;
}
```

例如 `[[0, 0, 1], [1, 0, 0]]` 返回 `3`；单个可通过格子返回 `0`。按层扩展并在入队时标记，首次到达即最少步数。时间、空间均 O(行数 × 列数)。若边的代价不相同，普通 BFS 不保证最优，需要按权重选择算法。

---

## Q445｜贪心和动态规划如何根据条件选择？

**原创练习**：给若干非负整数面额，每种可无限使用，求凑出非负整数金额 `amount` 所需最少硬币数；无解返回 `-1`。忽略零面额。

```js
function minCoins(coins, amount) {
  // dp[x] 记录凑成金额 x 所需的最少硬币数。
  const dp = Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let total = 1; total <= amount; total++) {
    for (const coin of coins) {
      if (coin > 0 && coin <= total) dp[total] = Math.min(dp[total], dp[total - coin] + 1);
    }
  }
  return Number.isFinite(dp[amount]) ? dp[amount] : -1;
}
```

例如面额 `[1, 3, 4]`、金额 `6`，结果是 `2`（3 + 3）；每次先选最大面额会得到 4 + 1 + 1，不能证明最优。状态 `dp[x]` 表示凑成 x 的最少数量，转移枚举最后一枚硬币。时间 O(amount × 面额数)，空间 O(amount)，金额很大时要先考虑资源限制。测试金额 0、无解、重复面额和零面额。

---

## Q446｜怎样用哈希表统计并按规则输出？

**原创练习**：给一个字符串数组，返回出现次数最多的字符串；次数相同时，按 JavaScript 字符串默认顺序选择较小的。输入非空。

```js
function mostFrequent(words) {
  const counts = new Map();
  // 先统计，再处理并列规则，避免依赖输入顺序。
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  let best = '', max = 0;
  for (const [word, count] of counts) {
    if (count > max || (count === max && word < best)) {
      best = word;
      max = count;
    }
  }
  return best;
}
```

例如 `['go', 'js', 'go', 'js']` 返回 `go`。预期时间 O(n)，空间 O(u)，u 是不同字符串个数；字符串比较成本还与长度有关。注意题目是否要求区分大小写或按其他语言的排序规则。

---

## Q447｜二分查找怎样找到第一个符合条件的位置？

**原创练习**：在非降序数组中找到第一个大于等于 `target` 的下标；如果不存在，返回数组长度。

```js
function lowerBound(nums, target) {
  let left = 0, right = nums.length;
  // 答案位于半开区间 [left, right] 的候选边界中。
  while (left < right) {
    const mid = left + Math.floor((right - left) / 2);
    if (nums[mid] >= target) right = mid;
    else left = mid + 1;
  }
  return left;
}
```

例如 `[1, 2, 2, 5]` 查找 2 返回 1，查找 6 返回 4。时间 O(log n)、额外空间 O(1)。测试空数组、全部相等和目标落在两端；该写法依赖数组有序，不能直接用于乱序数组。

---

## Q448｜如何用贪心安排尽可能多的不重叠任务？

**原创练习**：每个任务是 `[开始, 结束]`，保证开始小于结束；同一时刻只能处理一个任务，前一任务结束时可立即开始下一任务。求最多能完成几个任务。

```js
function maxNonOverlapping(intervals) {
  // 按结束时间排序，先留出最多的后续时间；复制以保留原输入。
  const ordered = [...intervals].sort((a, b) => a[1] - b[1]);
  let count = 0, end = -Infinity;
  for (const [start, finish] of ordered) {
    if (start >= end) {
      count++;
      end = finish;
    }
  }
  return count;
}
```

例如 `[[1, 4], [2, 3], [3, 5]]` 最多选 2 个。按最早结束选择，替换任何同轮更晚结束的可选任务都不会减少后续可选空间。时间 O(n log n)，复制数组需要 O(n) 空间；若任务有收益、目标是最大总收益，就不能直接沿用这一贪心规则。

---
