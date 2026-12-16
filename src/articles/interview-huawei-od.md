---
id: "interview-huawei-od"
title: "华为 OD 机试：备考路线与算法练习"
category: "华为 OD 机试"
description: "从输入输出到滑动窗口、前缀和、单调队列、差分、扫描线、树状数组和线段树，结合搜索、贪心和动态规划练习机试。"
kind: "手写题解"
tags: ["华为OD", "机试", "JavaScript", "算法"]
aliases: ["华为 OD", "OD机考", "机试准备", "ACM输入输出"]
related: ["interview-coding"]
addedAt: "2026-12-03"
updatedAt: "2026-12-16"
reviewedAt: "2026-12-06"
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

console.log(longestWithinLimit([2, 1, 0, 3], 3)); // 3，取前 3 项
```

例如 `[2, 1, 0, 3]`、`limit = 3` 返回 `3`。非负数保证扩大窗口不会让和变小，左端右移不会让和增大；左右指针各最多移动 n 次，时间 O(n)、额外空间 O(1)。**追问**：如果允许负数还能直接用吗？不能，例如 `[4, -2]`、限制为 3，整段合法，但算法会过早丢掉 4。Q466 用这个反例演示如何改用前缀最大值和二分查找。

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

const rangeSum = makeRangeSum([3, -1, 4, 2]);
console.log(rangeSum(1, 3)); // 5，下标从 0 开始，两端都计入
```

例如数组 `[3, -1, 4, 2]`，查询 `[1, 3]` 得到 `5`。`prefix[i]` 表示前 `i` 个数之和，左闭右闭区间要用 `prefix[right + 1] - prefix[left]`。预处理时间及空间 O(n)，单次查询 O(1)；如果数组经常修改，静态前缀和要重建，可根据需求考虑树状数组等结构。如果只在全部修改结束后输出一次，先看 Q469 的差分数组。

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

## Q449｜字符串嵌套结构如何用栈解析？

**识别信号**：表达式包含成对括号，遇到内层结构时，必须记住外层尚未处理完的信息。

**思路**：从左向右扫描；遇到 `(` 记录当前位置，遇到 `)` 弹出最近未匹配的左括号。栈为空时遇右括号，或结束时栈不为空，都说明不匹配。

**原创练习**：只允许小写字母和圆括号，返回括号是否正确嵌套；空串视为有效。

```js
function validParens(text) {
  let depth = 0;
  for (const char of text) {
    if (char === '(') depth++;
    else if (char === ')') {
      if (depth === 0) return false; // 不能让右括号先于左括号出现
      depth--;
    }
  }
  return depth === 0;
}
```

例如 `a(b(c)d)` 为 `true`，`)(` 为 `false`。本题只有一种括号，用计数器即可；多种括号或需要记录每层内容时才需要栈。时间 O(n)，额外空间 O(1)。

---

## Q450｜如何寻找不含重复字符的最长连续片段？

**识别信号**：求连续子串的最长长度，且重复字符会让当前片段失效。

**思路**：用滑动窗口保存当前无重复片段，哈希表记录字符最近出现位置；重复字符仍在窗口中时，把左边界跳到其后，再更新答案。

```js
function longestUnique(text) {
  const chars = Array.from(text); // 按 Unicode 码点遍历，不按 UTF-16 单元拆分
  const last = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < chars.length; right++) {
    const char = chars[right];
    if (last.has(char)) left = Math.max(left, last.get(char) + 1);
    last.set(char, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}
```

例如 `abba` 返回 `2`，`😀a😀` 返回 `2`。`Math.max` 防止左边界倒退；这里按码点计数，复合表情不一定等于用户感知的一个字符。时间 O(n)，空间 O(u)，u 为不同码点数。

---

## Q451｜有负数时怎样统计和等于目标的连续区间？

**识别信号**：要求连续区间数量，元素允许负数，普通非负滑窗的单调性不成立。

**思路**：若当前前缀和为 `sum`，之前前缀和为 `sum - target` 的每个位置都对应一个答案。用哈希表统计此前各前缀出现次数；先查询再登记当前前缀。

```js
function countTargetRanges(nums, target) {
  const counts = new Map([[0, 1]]); // 空前缀让从下标 0 开始的区间也能计入
  let sum = 0, answer = 0;
  for (const value of nums) {
    sum += value;
    answer += counts.get(sum - target) ?? 0;
    counts.set(sum, (counts.get(sum) ?? 0) + 1);
  }
  return answer;
}

console.log(countTargetRanges([0, 0], 0)); // 3，两个单元素区间加上整个数组
```

例如 `[1, -1, 1]`、目标 `1` 返回 `3`；`[0, 0]`、目标 `0` 返回 `3`。预期时间 O(n)、空间 O(n)。假设中间和及计数在 JavaScript 安全整数范围内；不要先登记当前前缀，否则目标为 0 时会多算空区间。

**换个问法**：和恰好等于目标时，求数量要记出现次数，求最长长度要记首次出现的位置，求最短长度要记最近一次出现的位置。如果条件改成和至少达到目标，单查一个键就会漏解，见 Q467。

---

## Q452｜如何统计网格中的连通区域？

**识别信号**：要求区域个数或面积；上下左右相邻且满足条件的格子归为一组。

**思路**：扫描网格，遇到未访问的目标格就开始一次 DFS/BFS，标记它能到达的所有格子；每启动一次搜索，区域数加一。

```js
function countRegions(grid) {
  const rows = grid.length, cols = grid[0]?.length ?? 0;
  const seen = new Set();
  let regions = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const key = `${r},${c}`;
    if (grid[r][c] !== 1 || seen.has(key)) continue;
    regions++;
    const stack = [[r, c]];
    seen.add(key); // 入栈时标记，避免同一格重复入栈
    while (stack.length) {
      const [x, y] = stack.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, next = `${nx},${ny}`;
        if (nx >= 0 && nx < rows && ny >= 0 && ny < cols && grid[nx][ny] === 1 && !seen.has(next)) {
          seen.add(next);
          stack.push([nx, ny]);
        }
      }
    }
  }
  return regions;
}
```

矩形网格 `[[1, 0], [0, 1]]` 返回 `2`；对角线不连接。时间和空间均 O(rows × cols)。这里不改原网格；若题目允许原地标记，也要先确认后续是否需要原数据。

---

## Q453｜多个起点同时扩散如何计算最短轮数？

**识别信号**：多个起点同时向相邻位置传播，求到达所有目标所需的最少轮数，每次移动代价相同。

**思路**：把所有起点作为第 0 层一次入队，执行多源 BFS。新格子首次入队时就确定到最近起点的最短距离。必须区分障碍、未访问和起点。

**原创练习**：矩形网格中 `2` 为起点、`0` 为待到达格子、`1` 为障碍。返回到达所有 `0` 的最少轮数；若存在不可到达的 `0` 返回 `-1`，没有 `0` 返回 `0`。

```js
function spreadMinutes(grid) {
  const rows = grid.length, cols = grid[0]?.length ?? 0;
  const queue = [], seen = new Set();
  let remaining = 0, minutes = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (grid[r][c] === 2) { queue.push([r, c, 0]); seen.add(`${r},${c}`); }
    if (grid[r][c] === 0) remaining++;
  }
  for (let head = 0; head < queue.length; head++) {
    const [r, c, distance] = queue[head];
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr, nc = c + dc, key = `${nr},${nc}`;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 0 && !seen.has(key)) {
        seen.add(key); remaining--; minutes = distance + 1;
        queue.push([nr, nc, minutes]);
      }
    }
  }
  return remaining ? -1 : minutes;
}
```

例如 `[[2, 0, 0]]` 返回 `2`，`[[2, 1, 0]]` 返回 `-1`。时间和空间均 O(rows × cols)。带不同传播代价时不能直接使用普通 BFS。

---

## Q454｜选择路径时，搜索和回溯有什么区别？

**识别信号**：需要枚举所有可行组合或路径，而不是只判断某个状态是否可达；同一元素在一条路径中是否可重复使用由题意决定。

**思路**：记录当前选择，递归进入下一步；返回时撤销选择，避免影响其他分支。结果保存副本，不能直接保存会继续变化的数组。

**原创练习**：给不同的整数，返回所有长度为 2 的组合，组合内部保留原始顺序；输入少于两个数返回空数组。

```js
function pairs(nums) {
  const result = [], path = [];
  function visit(start) {
    if (path.length === 2) { result.push([...path]); return; }
    for (let i = start; i < nums.length; i++) {
      path.push(nums[i]);
      visit(i + 1); // 只往后选，避免 [a,b] 与 [b,a] 重复
      path.pop();
    }
  }
  visit(0);
  return result;
}
```

`[1, 2, 3]` 得到 `[[1, 2], [1, 3], [2, 3]]`。本题时间及结果空间 O(n²)，递归深度 O(1)（最多两层）；更一般的组合枚举可能指数增长，需根据数据规模判断。

---

## Q455｜并查集如何判断节点是否连通？

**识别信号**：边逐条加入，反复询问两个节点是否属于同一连通组；无需输出组内路径。

**思路**：每个节点指向父节点，`find` 找代表元并做路径压缩；合并时把一个根连接到另一个根，按大小合并减少树高。

```js
function countGroups(n, edges) {
  const parent = Array.from({ length: n }, (_, i) => i), size = Array(n).fill(1);
  let groups = n;
  function find(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]]; // 路径压缩
      x = parent[x];
    }
    return x;
  }
  for (const [a, b] of edges) {
    let ra = find(a), rb = find(b);
    if (ra === rb) continue;
    if (size[ra] < size[rb]) [ra, rb] = [rb, ra];
    parent[rb] = ra; size[ra] += size[rb]; groups--;
  }
  return groups;
}
```

输入 `n = 4`、边 `[[0,1],[1,2],[0,2]]` 返回 `2`；重复边不会重复减少组数。假设节点编号在 `[0, n)`。按大小合并和路径压缩的摊还时间近似 O((n + m) α(n))，空间 O(n)。并查集不能直接给出具体路径，也不擅长处理删边。

---

## Q456｜任务存在依赖时如何排序和发现循环？

**识别信号**：任务必须在依赖完成后执行，需要可行顺序，或者判断依赖是否有环。

**思路**：构建「前置任务 → 后续任务」邻接表及入度；所有入度为 0 的任务入队，移除时递减后续任务入度。最终处理数量不足说明有环。

```js
function taskOrder(n, dependencies) {
  const next = Array.from({ length: n }, () => []), indegree = Array(n).fill(0);
  const edges = new Set();
  for (const [before, after] of dependencies) {
    const key = `${before},${after}`;
    if (edges.has(key)) continue; // 同一依赖重复出现不应重复计数
    edges.add(key); next[before].push(after); indegree[after]++;
  }
  const queue = [];
  for (let i = 0; i < n; i++) if (indegree[i] === 0) queue.push(i);
  for (let head = 0; head < queue.length; head++) {
    for (const neighbor of next[queue[head]]) if (--indegree[neighbor] === 0) queue.push(neighbor);
  }
  return queue.length === n ? queue : null;
}
```

`n = 3`、依赖 `[[0,1],[1,2]]` 返回 `[0,1,2]`；`[[0,1],[1,0]]` 返回 `null`。假设编号合法，顺序不唯一时允许返回任一合法顺序。时间与空间 O(n + m)；若要求字典序最小，需明确增加优先队列等选择策略。

---

## Q457｜边的代价不同时如何计算最短距离？

**识别信号**：求带权图从起点到各节点的最低代价，且所有边权非负。

**思路**：Dijkstra 每次选出未确定且当前距离最小的节点，用它松弛相邻边。下面用线性扫描实现，便于理解；大图可改为优先队列。

```js
function shortestCosts(n, edges, start) {
  const graph = Array.from({ length: n }, () => []), dist = Array(n).fill(Infinity), done = Array(n).fill(false);
  for (const [from, to, cost] of edges) graph[from].push([to, cost]); // 本题为有向图
  dist[start] = 0;
  for (let step = 0; step < n; step++) {
    let node = -1;
    for (let i = 0; i < n; i++) if (!done[i] && (node === -1 || dist[i] < dist[node])) node = i;
    if (node === -1 || dist[node] === Infinity) break;
    done[node] = true;
    for (const [to, cost] of graph[node]) dist[to] = Math.min(dist[to], dist[node] + cost);
  }
  return dist.map(value => value === Infinity ? -1 : value);
}
```

`n = 4`、边 `[[0,1,4],[0,2,1],[2,1,1]]`、起点 0，返回 `[0,2,1,-1]`。假设编号合法、边权非负且结果在安全整数范围内。时间 O(n² + m)，空间 O(n + m)；存在负权边时不能直接使用 Dijkstra。

---

## Q458｜数据流的前 K 大为什么适合用最小堆？

**识别信号**：数据不断到来，只需要当前最大的 K 个或第 K 大，无法预先确定全部数据。

**思路**：维护最多 K 个元素的小顶堆。堆顶是已保留元素中的最小值；新值大于堆顶才替换并下沉。元素不足 K 个时尚无第 K 大值。

```js
function kthLargestStream(values, k) {
  const heap = [], answers = [];
  for (const value of values) {
    if (heap.length < k) {
      heap.push(value);
      let i = heap.length - 1;
      while (i > 0) {
        const p = Math.floor((i - 1) / 2);
        if (heap[p] <= heap[i]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]]; i = p;
      }
    } else if (value > heap[0]) {
      heap[0] = value;
      let i = 0;
      while (true) {
        let smallest = i, left = 2 * i + 1, right = left + 1;
        if (left < heap.length && heap[left] < heap[smallest]) smallest = left;
        if (right < heap.length && heap[right] < heap[smallest]) smallest = right;
        if (smallest === i) break;
        [heap[i], heap[smallest]] = [heap[smallest], heap[i]]; i = smallest;
      }
    }
    answers.push(heap.length < k ? null : heap[0]);
  }
  return answers;
}
```

`values = [4, 2, 5, 3]`、`k = 2` 返回 `[null, 2, 4, 4]`。约定 `k` 是正整数。每次插入最多 O(log k)，堆空间 O(k)，返回的答案另需 O(n) 空间。离线且数据较少时，直接排序可能更容易实现。

---

## Q459｜背包题中为什么有时要倒序遍历？

**识别信号**：每个物品只能选一次，判断能否凑出目标；区别于每种硬币可重复使用的完全背包。

**思路**：`dp[sum]` 表示此前物品是否能凑出该和；遍历一个物品时，金额从大到小更新，避免同一轮重复使用它。

```js
function canReachOnce(nums, target) {
  const dp = Array(target + 1).fill(false);
  dp[0] = true;
  for (const value of nums) {
    for (let sum = target; sum >= value; sum--) {
      dp[sum] ||= dp[sum - value];
    }
  }
  return dp[target];
}
```

例如 `[2, 3]`、目标 `4` 返回 `false`；若错误地正序更新，就会把 2 使用两次。假设数组和目标都是非负整数。时间 O(n × target)，空间 O(target)；目标很大时应考虑资源限制。

---

## Q460｜遇到陌生机试题，如何选择和复盘解题思路？

先把题意翻译成输入、输出、数据范围和约束；写出一个小例子与暴力做法，再根据规模和性质选择方法。以下是题型识别索引，题号可在本站题库直接搜索：

| 看到的条件 | 优先考虑 | 关键判断与练习 |
| --- | --- | --- |
| 文本按格式解析、括号或嵌套 | 字符扫描、计数器或栈 | 顺序是否影响结果？多种括号需匹配类型；Q449 |
| 频率、去重、配对 | 哈希表 | 记录次数还是下标？并列如何排序？Q446 |
| 最长或最短连续片段 | 滑动窗口 | 状态变化是否具备单调性？去重可记录上次位置；Q442、Q450 |
| 连续区间求和、含负数 | 前缀和，必要时结合哈希 | 查询单段用前缀差；计数先查再登记；Q443、Q451 |
| 有序数据或答案具备单调性 | 二分 | 不变量和边界是什么？找第一个满足还是最后一个满足？Q447 |
| 排序后依次选择，目标全局最优 | 排序加贪心 | 先证明交换后不变差，再处理边界；不能只靠样例；Q441、Q448 |
| 网格区域或所有可能路径 | DFS/BFS 或回溯 | 连通性可全局标记；枚举路径需按题意回退标记；Q452、Q454 |
| 等权最短路径或同步传播 | 单源或多源 BFS | 起点同时入队，首次到达是最短层数；Q444、Q453 |
| 动态合并连通组 | 并查集 | 只判断连通或组数时适用；删边和具体路径需其他方法；Q455 |
| 前置关系与执行顺序 | 拓扑排序 | 方向、重复边、零入度和有环都要检查；Q456 |
| 带非负权重的最短路径 | Dijkstra | 全部边权须非负；按稀疏或稠密选择实现；Q457 |
| 连续维护前 K 名 | 堆或优先队列 | 留最大 K 个用小顶堆，注意未满 K 与并列；Q458 |
| 最优值、可达性、组合数 | 动态规划 | 先定义状态，再写转移、初值和遍历顺序；Q445、Q459 |
| 有序数组中寻找配对 | 对撞双指针 | 偏小移动左端，偏大移动右端；Q461 |
| 固定长度的频率匹配 | 定长滑动窗口 | 每次加入右端并移除左端；Q462 |
| 寻找右侧第一个更大值 | 单调栈 | 注意严格大于还是允许相等；Q463 |
| 单调可行条件下求最小值 | 二分答案 | 上界必须可行，检查函数应符合题意；Q464 |
| 非空连续片段的最大和 | 线性动态规划 | 全负数时不能默认答案为 0；Q465 |
| 含负数，和不超过上限的最长区间 | 前缀最大值 + 二分 | 找到最早达到门槛的前缀；Q466 |
| 含负数，和至少达到目标的最短区间 | 前缀和 + 单调队列 | 队首达标后结算，队尾淘汰更早且更大的前缀；Q467 |
| 每个固定窗口内的峰值 | 单调队列 | 存下标以识别过期值，队首取最大值；Q468 |
| 批量修改连续编号，最后一次输出 | 差分数组 | 闭区间在右端点的下一格撤销；Q469 |
| 时刻跨度大，只问最大并发 | 扫描线 | 左闭右开区间在结束时撤销，同一时刻合并后统计；Q470 |
| 峰值分多次出现，求总时长 | 扫描线 + 相邻时刻差 | 出现更高峰值时，旧峰值时长要清零；Q471 |
| 按顺序追加非负负载，求首次超限 | 二分指令条数 + 差分 | 先证明超限后不会恢复，再找第一条失败指令；Q472 |
| 区间加减后穿插单点查询 | 差分 + 树状数组 | 每次只改两个差分点，查询时取当前前缀和；Q473 |
| 允许撤销，仍要求首次超限 | 线段树 + 懒标记 | 每条指令后检查全局最大偏差，防止错过短暂超限；Q474 |

**区间题练习顺序**：先做 Q442，再把输入换成含负数的 Q466。接着将目标从“最长且不超限”改成“最短且达标”，用 Q467 解释为什么要换掉候选起点。做完 Q468 后，比较两道单调队列题中队首出队的理由。接着用 Q469 和 Q470 对照端点规则，独立完成 Q471 和 Q472。进阶时用 Q473 和 Q474 比较单点查询与全局最值。可从首页的「华为 OD 学习路径」进入分步练习。

Q466–Q474 都是本站编写的专项练习。选择 JavaScript，复制整段代码即可运行默认样例。也可以在「练习输入」中按题意填入空白分隔的整数。假设输入格式合法，所有数值及运算结果均在安全整数范围内。

复盘每题时，至少记录：**为什么选择它、状态或不变量是什么、复杂度是否满足范围、哪组反例能打破错误解法**。计时做完模拟卷后，优先修复读题、输入输出和边界错误，再针对薄弱题型各做两到三道变式。

这份索引覆盖本专题已整理的主要思路，并不表示已逐题阅读或收录第三方网站的全部题目；原站更多模拟卷见 [AlgoMooc 模拟考](https://www.algomooc.com/exams)。

---

## Q461｜已排序数组中怎样查找两个数的目标和？

**识别信号**：数组已按非降序排列，需要寻找两个不同位置的数，它们的和等于目标。

**思路**：左右指针分别指向最小和最大候选数；和偏小则左指针右移，和偏大则右指针左移。这样每次排除一批不可能的组合。

```js
function findSortedPair(nums, target) {
  let left = 0, right = nums.length - 1;
  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) return [left, right];
    if (sum < target) left++;
    else right--;
  }
  return null;
}
```

例如 `[-4, 1, 4, 7]`、目标 `5` 返回 `[1, 2]`，下标从 0 开始；无解返回 `null`。有多个答案时返回任意一个。时间 O(n)，额外空间 O(1)。前提是输入已经排序；如先排序，还需保留原始下标，并计入排序开销。

---

## Q462｜定长窗口如何寻找包含指定字符的片段？

**识别信号**：窗口长度固定，关心窗口内字符频率，而不是字符顺序。

**原创练习**：字符串只含小写英文字母；返回所有与 `pattern` 字符频率相同的子串起始下标。`pattern` 非空。

```js
function findAnagramWindows(text, pattern) {
  const need = Array(26).fill(0), window = Array(26).fill(0), result = [];
  const index = char => char.charCodeAt(0) - 97;
  for (const char of pattern) need[index(char)]++;
  for (let right = 0; right < text.length; right++) {
    window[index(text[right])]++;
    if (right >= pattern.length) window[index(text[right - pattern.length])]--;
    // 字母表大小固定为 26；比较频率前先确保窗口长度足够。
    if (right + 1 >= pattern.length && need.every((count, i) => count === window[i])) {
      result.push(right - pattern.length + 1);
    }
  }
  return result;
}
```

例如 `text = 'abab'`、`pattern = 'ab'` 返回 `[0, 1, 2]`；模式比文本长时返回空数组。时间 O(n × 26 + m)，额外空间 O(26)，结果数组另需 O(n)。如果字符集不固定，需改用映射，并明确 Unicode 的计数单位。

---

## Q463｜如何找到右侧第一个更大的数？

**识别信号**：对每个位置查找右侧最近的、满足大小条件的位置或数值。

**思路**：用栈保存还没找到答案的下标，保持对应数值非递增；遇到更大的数，就为栈顶及其后符合条件的下标填写答案。

```js
function nextGreater(nums) {
  const answer = Array(nums.length).fill(null), stack = [];
  for (let i = 0; i < nums.length; i++) {
    while (stack.length && nums[i] > nums[stack[stack.length - 1]]) {
      answer[stack.pop()] = nums[i];
    }
    stack.push(i);
  }
  return answer;
}
```

`[2, 1, 2, 4, 3]` 返回 `[4, 2, 4, null, null]`。相等不算更大，因此用严格大于。每个下标最多入栈和出栈一次，时间 O(n)、空间 O(n)。若题目问距离而非数值，记录下标差即可。

---

## Q464｜如何对最小可行容量使用二分？

**识别信号**：容量越大越容易满足要求，需要求最小可行值；能编写一个判断指定容量是否可行的函数。

**原创练习**：正整数数组表示按固定顺序装运的货物重量，每天装连续的一段；给定正整数 `days`，求规定天数内装完的最小单日容量。非空数组和总重量均在安全整数范围内。

```js
function minimumCapacity(weights, days) {
  let left = 0, right = 0;
  for (const weight of weights) { left = Math.max(left, weight); right += weight; }
  function feasible(capacity) {
    let usedDays = 1, current = 0;
    for (const weight of weights) {
      if (current + weight > capacity) { usedDays++; current = 0; }
      current += weight;
    }
    return usedDays <= days;
  }
  while (left < right) {
    const mid = left + Math.floor((right - left) / 2);
    if (feasible(mid)) right = mid; // mid 可行，答案不会更大
    else left = mid + 1;
  }
  return left;
}
```

`[3, 2, 2, 4]`、`days = 2` 返回 `6`。容量至少是最重货物，至多是总重量；时间 O(n log S)，S 为总重量，额外空间 O(1)。用循环求最大值，避免大数组展开时的参数数量限制。

---

## Q465｜全是负数时怎样求最大连续和？

**识别信号**：求非空连续区间的最大和，数字可能为负；不能默认空区间和 0 是合法答案。

**思路**：`ending` 表示以当前位置结尾的最大连续和：要么从当前元素重新开始，要么接上前一段。每步同时更新全局最大值。

```js
function maxSubarraySum(nums) {
  let ending = nums[0], best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    ending = Math.max(nums[i], ending + nums[i]);
    best = Math.max(best, ending);
  }
  return best;
}
```

`[-3, -1, -4]` 返回 `-1`；`[2, -1, 3]` 返回 `4`。约定输入非空且计算结果在安全整数范围内。时间 O(n)、空间 O(1)；如果需要输出起止位置，还需在状态变化时记录下标。

---

## Q466｜允许负数时，怎样找到和不超过上限的最长连续区间？

一天内每笔操作会增加或退回费用。给定整数数组和上限 `limit`，求总费用不超过上限的最长非空连续区间长度，无解输出 `0`。输入依次为 `n limit` 和 n 个整数，n 至多 10 万。

**先试反例**。输入 `2 3 4 -2`，读到 4 时就缩小窗口，会丢掉后面可以被退款抵消的费用。正确答案是 2。

**推导**。令 `P[j]` 为前 j 项之和。固定右端 j，区间 `[i, j)` 合法等价于 `P[i] >= P[j] - limit`。为了尽量长，要找最早的 i。原始前缀和会上下波动，改为维护 `high[i] = max(P[0], …, P[i])`。它第一次达到门槛时，必然是当前位置的前缀和让它达标，所以可以直接用这个下标计算长度。

```js
function longestAffordable(nums, limit) {
  const high = [0]; // 空前缀允许区间从第一笔开始
  let sum = 0, best = 0;
  for (let j = 1; j <= nums.length; j++) {
    sum += nums[j - 1];
    const threshold = sum - limit;
    // 只查已有的前缀 [0, j)，返回 j 表示没有合法起点。
    let left = 0, right = j;
    while (left < right) {
      const mid = Math.floor((left + right) / 2);
      if (high[mid] >= threshold) right = mid;
      else left = mid + 1;
    }
    best = Math.max(best, j - left);
    high.push(Math.max(high[j - 1], sum));
  }
  return best;
}

const [n, limit, ...costs] = (stdin.trim() || '2 3 4 -2').split(/\s+/).map(Number);
console.log(longestAffordable(costs.slice(0, n), limit));
```

**手算**。第一笔的门槛是 1，只有空前缀 0，找不到起点。第二笔的门槛变成 -1，在 `[0, 4]` 中第一个达标的位置为 0，长度为 `2 - 0 = 2`。时间 O(n log n)，空间 O(n)。如果没有退款且上限非负，Q442 的双指针可降到 O(n) 时间和 O(1) 额外空间。

---

## Q467｜含负数的数组中，怎样用单调队列找和至少为目标值的最短区间？

某服务每分钟的净收益可正可负，求累计收益至少为正整数 `target` 的最短非空连续时段长度，无解输出 `-1`。输入依次为 `n target` 和 n 个整数，n 至多 10 万。

输入 `3 5 2 -3 5` 应输出 `1`。整段和只有 4，如果只在窗口达标后才尝试移除左端，就看不到最后一分钟单独达标。

**队列里存什么？** 存候选起点的前缀下标，按下标递增、前缀和严格递增排列。右端每前进一步，做两种不同的删除。

- **从头结算**。若 `P[j] - P[i] >= target`，起点 i 已经找到它能配到的最早终点。换更晚的终点只会更长。继续检查下一个起点，看能否更短。
- **从尾淘汰**。若 `i < j` 且 `P[i] >= P[j]`，以后从 j 开始能得到更大的和或相同的和，且长度更短。旧起点 i 可以丢弃。

```js
function shortestAtLeast(nums, target) {
  const prefix = [0], queue = [0];
  let head = 0, best = Infinity;
  for (let j = 1; j <= nums.length; j++) {
    prefix.push(prefix[j - 1] + nums[j - 1]);
    // 用 head 移动队首，避免每次删除都搬动整个数组。
    while (head < queue.length && prefix[j] - prefix[queue[head]] >= target) {
      best = Math.min(best, j - queue[head]);
      head++;
    }
    // 相同前缀和保留较晚的下标，可以得到更短的区间。
    while (head < queue.length && prefix[queue[queue.length - 1]] >= prefix[j]) {
      queue.pop();
    }
    queue.push(j);
  }
  return best === Infinity ? -1 : best;
}

const [n, target, ...gains] = (stdin.trim() || '3 5 2 -3 5').split(/\s+/).map(Number);
console.log(shortestAtLeast(gains.slice(0, n), target));
```

**跟踪队列**。示例前缀和为 `[0, 2, -1, 4]`。读到 -1 时，下标 0 和 1 都从队尾删除，只剩新下标 2。读到 4 时，`4 - (-1) = 5`，从队首取出 2，得到长度 1。每个下标最多入队、出队各一次，时间和空间均为 O(n)。

**追问**：为什么队首用 `while`？试试 `3 5 1 1 5`。最后一步三个起点都达标，只弹一次会得到 3，漏掉答案 1。

---

## Q468｜滑动窗口最大值如何用单调队列在线性时间求出？

给出 n 次延迟采样，按时间顺序输出每连续 k 次采样的最大值。输入为 `n k` 和 n 个整数，满足 `1 ≤ k ≤ n ≤ 100000`。输入 `6 3 4 4 1 2 5 3` 应输出 `4 4 5 5`。

**先想清楚重复值**。前两次采样都是 4。窗口右移时，第一个 4 过期，第二个还在。保留下标才能区分它们。遇到更晚且不小的值，旧值更早过期，以后不可能单独成为最大值。

```js
function windowPeaks(nums, k) {
  const queue = new Array(k), peaks = [];
  let head = 0, tail = 0;
  for (let i = 0; i < nums.length; i++) {
    // [head, tail) 是有效队列，取模后反复使用 k 个存储位置。
    if (head < tail && queue[head % k] <= i - k) head++;
    // 从队首到队尾，采样值严格递减。相等时保留更新的下标。
    while (head < tail && nums[queue[(tail - 1) % k]] <= nums[i]) tail--;
    queue[tail % k] = i;
    tail++;
    if (i >= k - 1) peaks.push(nums[queue[head % k]]);
  }
  return peaks;
}

const [n, k, ...values] = (stdin.trim() || '6 3 4 4 1 2 5 3').split(/\s+/).map(Number);
console.log(windowPeaks(values.slice(0, n), k).join(' '));
```

**和 Q467 对比**。这里每次只往前走一格，队首最多过期一个下标，用 `if` 即可。读出峰值后要保留队首，它还可能是下一个窗口的峰值。每个下标最多进出队列各一次，时间 O(n)，除输入输出外队列占 O(k) 空间。

**动手变式**。改成求每个窗口的最小值，只需把队尾淘汰条件中的 `<=` 改成 `>=`。用同一组输入验证，应得到 `1 1 1 2`。

---

## Q469｜大量连续区间加法，怎样用差分数组一次算出最终结果？

有 n 台服务器，编号从 1 到 n，初始负载都是 0。每条指令 `l r delta` 给编号在闭区间 `[l, r]` 的服务器统一增加 delta，负数表示减少。输入先给 `n m`，再给 m 条指令。只在最后输出每台服务器的负载。n 和 m 均不超过 10 万，端点合法。

**练习输入**

```text
5 3
1 3 2
3 5 4
2 2 -1
```

输出 `2 1 6 4 4`。第 3 台同时落在前两条指令内，负载为 6。第二条指令覆盖最后一台，必须给撤销操作预留位置。

**思路**。沿着编号从左到右扫描。只在 l 处记下增量，在 `r + 1` 处记下相反的增量。两次变化之间，累加值自然包含这条指令的影响。

```js
function finalLoads(n, updates) {
  // 下标 0 留空，n + 1 专门接收右端点为 n 的撤销操作。
  const diff = Array(n + 2).fill(0);
  for (const [left, right, delta] of updates) {
    diff[left] += delta;
    diff[right + 1] -= delta;
  }
  const loads = [];
  let current = 0;
  for (let i = 1; i <= n; i++) {
    current += diff[i]; // 累加变化量，还原当前位置的实际负载
    loads.push(current);
  }
  return loads;
}

const [n, m, ...data] = (stdin.trim() || '5 3 1 3 2 3 5 4 2 2 -1').split(/\s+/).map(Number);
const updates = Array.from({ length: m }, (_, i) => data.slice(3 * i, 3 * i + 3));
console.log(finalLoads(n, updates).join(' '));
```

**自查**。样例中下标 1 到 6 的差分值为 `[2, -1, 5, -2, 0, -4]`，累加前 5 项就得到输出。算法耗时 O(n + m)，除输入输出外占 O(n) 空间。Q443 适合数据固定后多次查询，这里适合多次修改后统一读取。如果每次修改后都要立刻回答查询，反复重算前缀会失去优势。

---

## Q470｜时间戳很稀疏时，怎样用扫描线求并发峰值和首次出现时刻？

每条任务 `start end units` 在时间段 `[start, end)` 占用 units 个资源。输入首个整数 m 表示任务数，接下来是 m 条任务。输出最大同时占用量及首次达到峰值的时刻。没有任务时输出 `0 -1`。约定 `0 ≤ start < end ≤ 10^9`，units 为正整数，任务至多 10 万条。

**练习输入**

```text
4
1 4 3
2 4 2
4 7 5
8 9 5
```

输出 `5 2`。时刻 4 有两个任务结束、一个任务开始，净变化为 0。如果先加 5 就更新峰值，会误报 10。时刻 8 再次达到 5，也不能覆盖最早的时刻 2。

```js
function peakUsage(tasks) {
  const changes = new Map();
  for (const [start, end, units] of tasks) {
    // 左闭右开，资源在 end 就已释放。同一时刻的变化先合并。
    changes.set(start, (changes.get(start) ?? 0) + units);
    changes.set(end, (changes.get(end) ?? 0) - units);
  }
  let current = 0, peak = 0, first = -1;
  // 只访问有变化的时间点，按数值排序，防止 10 排在 2 前面。
  for (const time of [...changes.keys()].sort((a, b) => a - b)) {
    current += changes.get(time);
    if (current > peak) {
      peak = current;
      first = time; // 严格增大才刷新，保留首次达到峰值的时刻
    }
  }
  return [peak, first];
}

const [m, ...data] = (stdin.trim() || '4 1 4 3 2 4 2 4 7 5 8 9 5').split(/\s+/).map(Number);
const tasks = Array.from({ length: m }, (_, i) => data.slice(3 * i, 3 * i + 3));
console.log(peakUsage(tasks).join(' '));
```

**如何选型**。Q469 要列出每个编号的结果，可以直接开数组。这里相邻事件之间占用量恒定，哪怕空闲一亿秒也只需处理两端。设不同事件时刻有 u 个，按哈希表平均常数操作估计，时间 O(m + u log u)，辅助空间 O(u)。

**追问**。如果还要求峰值持续的总时长，先求出峰值，再按时间顺序扫描一遍。处理完时刻 t 的变化后，若当前值等于峰值，就累加到下一事件的时间差。样例中为 `(4 - 2) + (7 - 4) + (9 - 8) = 6`。Q471 演示怎样只扫描一遍有序事件就算出总时长。

---

## Q471｜并发峰值出现多次，怎样计算它持续的总时长？

**独立练习**。一批任务分别在 `[start, end)` 占用 `units` 个资源。先输入任务数 m，接着每条任务输入三个整数 `start end units`。输出峰值和处于峰值的总时长。若没有任务，输出 `0 0`。任务不超过 10 万条，`0 ≤ start < end ≤ 10^9`，每条占用量为 1 到 10 万之间的整数。

```text
4
1 4 3
2 4 2
4 7 5
8 9 5
```

**先画时间轴**。时刻 4 结束的两条任务恰好释放 5 个资源，同时又有任务占用 5 个。这个时刻的净变化为零。

| 时段 | 占用量 | 对最终峰值时长的贡献 |
| --- | --- | --- |
| [1, 2) | 3 | 0 |
| [2, 4) | 5 | 2 |
| [4, 7) | 5 | 3 |
| [7, 8) | 0 | 0 |
| [8, 9) | 5 | 1 |

因此输出 `5 6`。如果只用最后结束时刻减去首次峰值时刻，会误把中间空闲的 1 个时间单位算进去。

**解题思路**。先合并每个时刻的变化量。处理完时刻 t 的变化后，当前占用量一直保持到下一个事件。若它超过此前最高值，就用这一段的长度替换旧时长；若持平，就累加。

```js
function peakDuration(tasks) {
  const changes = new Map();
  for (const [start, end, units] of tasks) {
    changes.set(start, (changes.get(start) ?? 0) + units);
    changes.set(end, (changes.get(end) ?? 0) - units);
  }
  const times = [...changes.keys()].sort((a, b) => a - b);
  let current = 0, peak = 0, duration = 0;
  // 最后一个事件之后所有任务都结束了，不再产生有效时段。
  for (let i = 0; i + 1 < times.length; i++) {
    current += changes.get(times[i]);
    const length = times[i + 1] - times[i];
    if (current > peak) {
      peak = current;
      duration = length; // 原来累计的时长对应旧峰值，全部作废
    } else if (current === peak) {
      duration += length;
    }
  }
  return [peak, duration];
}

const [m, ...data] = (stdin.trim() || '4 1 4 3 2 4 2 4 7 5 8 9 5').split(/\s+/).map(Number);
const tasks = Array.from({ length: m }, (_, i) => data.slice(3 * i, 3 * i + 3));
console.log(peakDuration(tasks).join(' '));
```

**自测**。把练习输入改为 `2 0 100 2 100 101 3`，输出应为 `3 1`。设不同事件时刻有 u 个，按哈希操作平均常数时间估计，总时间 O(m + u log u)，辅助空间 O(u)。若题目只问有任务运行的总时长，每段只需判断 `current > 0`，样例会得到 7。

---

## Q472｜按顺序增加服务器负载，怎样找出第一条超限指令？

**独立练习**。n 台服务器编号为 1 到 n，初始负载为 0。第一行输入 `n m`，第二行输入每台服务器的容量，随后 m 行按顺序给出 `left right delta`。每条指令给闭区间内的每台服务器增加 delta。找出第一次使任意服务器负载**严格超过**其容量的指令编号，从 1 开始。全部合法输出 0。

约定 `1 ≤ n ≤ 100000`、`0 ≤ m ≤ 100000`，容量和增量均为 0 到 10 亿之间的整数，区间端点合法。

```text
3 4
5 4 6
1 2 2
2 3 2
1 3 1
3 3 3
```

**手算**。前两条执行后负载为 `[2, 4, 2]`，第 2 台刚好满载。第三条执行后变为 `[3, 5, 3]`，第 2 台超限，所以输出 `3`。

**把两种方法组合起来**。先问“前 k 条执行完后是否超限”。用 Q469 的差分数组一次检查这 k 条指令。因为增量非负，任何一台服务器超限后都不会自行恢复，因此可以像 Q447 一样二分第一个判定为真的 k。这里搜索的是指令序号，服务器编号无需具有单调性。

```js
function firstOverload(capacities, updates) {
  const n = capacities.length;
  const diff = Array(n + 2).fill(0);
  const overloaded = count => {
    diff.fill(0); // 每次检查不同的前缀，不能叠加上次检查的结果
    for (let i = 0; i < count; i++) {
      const [left, right, delta] = updates[i];
      diff[left] += delta;
      diff[right + 1] -= delta;
    }
    let load = 0;
    for (let id = 1; id <= n; id++) {
      load += diff[id];
      if (load > capacities[id - 1]) return true; // 相等仍然合法
    }
    return false;
  };

  // 前 0 条一定合法，m + 1 只作哨兵，永远不会传给 overloaded。
  let low = 0, high = updates.length + 1;
  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2);
    if (overloaded(mid)) high = mid;
    else low = mid;
  }
  return high > updates.length ? 0 : high;
}

const [n, m, ...data] = (stdin.trim() || '3 4 5 4 6 1 2 2 2 3 2 1 3 1 3 3 3').split(/\s+/).map(Number);
const capacities = data.slice(0, n);
const updates = Array.from({ length: m }, (_, i) => data.slice(n + 3 * i, n + 3 * i + 3));
console.log(firstOverload(capacities, updates));
```

**复杂度与反例**。一次判定耗时 O(n + k)，最多二分 O(log(m + 1)) 次。含初始化总时间 O(n + (n + m) log(m + 1))，除输入外占 O(n) 空间。若允许撤销负载，容量为 5 的服务器依次收到 `+6、-2、+1`，判定结果为真、假、假。此时检查中点会错过第一条超限指令。小规模数据可以逐条模拟，大规模可考虑用支持区间加和全局最大值查询的线段树维护“负载减容量”。Q474 给出了完整实现。

---

## Q473｜区间加减和单点查询交替出现，怎样用树状数组查当前值？

**题目**。n 个仓库按 1 到 n 编号，初始库存变化量均为 0。输入第一行是 `n m`，接着按顺序执行 m 条指令。`1 l r d` 让闭区间 [l, r] 内每个仓库的变化量加 d，负数表示调出。`2 i` 查询仓库 i **此时**相对初始库存的变化量。按查询顺序输出一行，用空格分隔。

约定 `1 ≤ n, m ≤ 100000`，至少有一次查询，编号合法，`|d| ≤ 10^9`。变化量可以为负。

```text
5 7
2 3
1 2 4 5
2 4
1 3 5 -2
2 3
2 5
2 2
```

**先手算**。第一次查询时还没有调货。第一批调货后变化量为 `[0, 5, 5, 5, 0]`，第二批后为 `[0, 5, 3, 3, -2]`。输出 `0 5 3 -2 5`。如果等到最后统一做一次前缀和，第一次查询会错误地读到 3。

**从差分推导**。沿用 Q469 的差分，修改只需在 l 加 d，在 r + 1 减 d。查询 i 就是求差分数组前 i 项的和。每次从头累加，最坏要做 n × m 次操作。树状数组把前缀分成几个可以复用的区间。

- `lowbit(i) = i & -i` 取出二进制最低位的 1 所代表的数值。`tree[i]` 保存以 i 结尾、长度为 lowbit(i) 的那段**差分和**。
- 查第 5 项时，先取 `tree[5]` 对应的 [5, 5]，再取 `tree[4]` 对应的 [1, 4]。每次减去刚用完的区间长度，没有遗漏或重复。
- 改第 3 个差分值时，依次更新包含它的 `tree[3]` 和 `tree[4]`。下一站是 8，已超出本例范围。

```js
function queryChanges(n, commands) {
  const tree = Array(n + 1).fill(0);
  const lowbit = i => i & -i;
  const add = (index, delta) => {
    // 下标从 1 开始。若从 0 出发，lowbit(0) 为 0，循环无法前进。
    for (let i = index; i <= n; i += lowbit(i)) tree[i] += delta;
  };
  const answers = [];
  for (const [type, left, right, delta] of commands) {
    if (type === 1) {
      add(left, delta);
      add(right + 1, -delta); // right 等于 n 时循环自然跳过
    } else {
      let value = 0;
      // 查询指令只有两个字段，left 就是待查编号。
      for (let i = left; i > 0; i -= lowbit(i)) value += tree[i];
      answers.push(value);
    }
  }
  return answers;
}

const sample = '5 7  2 3  1 2 4 5  2 4  1 3 5 -2  2 3  2 5  2 2';
const [n, m, ...data] = (stdin.trim() || sample).split(/\s+/).map(Number);
let cursor = 0;
const commands = Array.from({ length: m }, () => {
  const start = cursor;
  cursor += data[start] === 1 ? 4 : 2; // 两种指令字段数不同
  return data.slice(start, cursor);
});
console.log(queryChanges(n, commands).join(' '));
```

**自测**。输入 `3 3 1 1 2 7 2 2 2 3`，输出应为 `7 0`。如果忘记在 r + 1 撤销，第二个结果会变成 7。初始化耗时 O(n)，每次修改或查询耗时 O(log(n + 1))，除输入输出外占 O(n) 空间。

**面试追问**。能不能直接用 `tree[n]` 得到所有仓库里的最大变化量？以样例为例，`tree[5]` 只存第 5 个差分值，等于 -5，实际最大变化量为 5。想随时获得全局最大值，可以看下一题中线段树的合并方式。

---

## Q474｜负载可以撤销，怎样用线段树找到首次超限指令？

**题目**。n 台服务器按 1 到 n 编号，初始负载均为 0。第一行输入 `n m`，第二行给出 n 个非负容量。随后 m 条指令 `l r d` 依次给闭区间 [l, r] 内每台服务器的负载加 d，允许负数撤销。输出首次使任意一台服务器**严格超过自身容量**的指令编号，从 1 开始。全程合法输出 0。

约定 `1 ≤ n ≤ 100000`、`0 ≤ m ≤ 100000`，容量与 d 的绝对值均不超过 10 亿，区间合法，撤销后负载非负。

```text
3 4
5 4 7
1 3 3
2 3 -2
1 2 3
1 1 -1
```

**先推翻旧解法**。一台容量为 5 的服务器依次收到 `+6、-2、+1`，负载是 6、4、5。Q472 在第二条检查当前负载，会把第一条也排除掉。这里「当前是否超限」可以由真变假。「曾经超限」仍然单调，但只看前 k 条的最终负载，无法判断中途发生过什么。

**把每台机器的标准统一到 0**。定义偏差为负载减容量。初始偏差就是负容量。每条指令给区间内的偏差同时加 d，最大偏差大于 0 时就找到了答案。

| 执行到 | 负载 | 各台偏差 | 最大偏差 |
| --- | --- | --- | --- |
| 初始 | 0, 0, 0 | -5, -4, -7 | -4 |
| 第 1 条 | 3, 3, 3 | -2, -1, -4 | -1 |
| 第 2 条 | 3, 1, 1 | -2, -3, -6 | -2 |
| 第 3 条 | 6, 4, 1 | 1, 0, -6 | 1 |
| 第 4 条 | 5, 4, 1 | 0, 0, -6 | 0 |

输出 `3`。第 3 条执行后，第 2 台恰好满载，超限的是第 1 台。第 4 条只用来说明为什么不能等到最后再检查。

**线段树存什么**。每个节点代表一段连续编号，父节点取两个子节点最大值。整段同时加 d，最大值也加 d。把这个增量先记在当前节点，等某次修改只覆盖其中一部分时，再把它传给两个子节点。这就是懒标记。样例第一条给整段加 3，第二条只改右边两台，此时左右两边都要继承之前的 3。

```js
function firstSignedOverload(capacities, updates) {
  const n = capacities.length;
  const peak = Array(4 * n).fill(0);
  const lazy = Array(4 * n).fill(0);
  const pull = p => {
    peak[p] = Math.max(peak[2 * p], peak[2 * p + 1]);
  };
  const build = (p, lo, hi) => {
    if (lo === hi) {
      peak[p] = -capacities[lo - 1]; // 服务器从 1 编号，容量数组从 0 开始
      return;
    }
    const mid = Math.floor((lo + hi) / 2);
    build(2 * p, lo, mid);
    build(2 * p + 1, mid + 1, hi);
    pull(p);
  };
  const apply = (p, delta) => {
    peak[p] += delta; // 当前节点已经计入这次修改
    lazy[p] += delta; // 子节点以后再补，多次整段更新要累加
  };
  const add = (p, lo, hi, left, right, delta) => {
    if (left <= lo && hi <= right) {
      apply(p, delta);
      return;
    }
    // 部分覆盖时先下传，否则回算父节点会丢掉之前整段增加的负载。
    if (lazy[p] !== 0) {
      apply(2 * p, lazy[p]);
      apply(2 * p + 1, lazy[p]);
      lazy[p] = 0; // 同一笔增量只下传一次
    }
    const mid = Math.floor((lo + hi) / 2);
    if (left <= mid) add(2 * p, lo, mid, left, right, delta);
    if (right > mid) add(2 * p + 1, mid + 1, hi, left, right, delta);
    pull(p);
  };

  build(1, 1, n);
  for (let i = 0; i < updates.length; i++) {
    const [left, right, delta] = updates[i];
    add(1, 1, n, left, right, delta);
    if (peak[1] > 0) return i + 1; // 根节点已包含所有尚未下传的增量
  }
  return 0;
}

const sample = '3 4  5 4 7  1 3 3  2 3 -2  1 2 3  1 1 -1';
const [n, m, ...data] = (stdin.trim() || sample).split(/\s+/).map(Number);
const capacities = data.slice(0, n);
const updates = Array.from({ length: m }, (_, i) => data.slice(n + 3 * i, n + 3 * i + 3));
console.log(firstSignedOverload(capacities, updates));
```

**自测**。输入 `2 2 4 4 1 2 4 2 2 1`，预期输出 `2`。第一条刚好满载，第二条只改最右边一台。把最后的 1 改成 -1，结果应变为 0。建树 O(n)，每条指令最多沿左右两条边界继续拆分，更新耗时 O(log(n + 1))，读取根节点 O(1)，辅助空间 O(n)。

**复盘选型**。只问最终各台负载，用 Q469 的差分。过程中只查某一台，用 Q473 的树状数组。要找第一次超限，增量全为非负时可以用 Q472 的二分加差分，允许撤销时可以按本题逐条更新全局最大偏差。先说明每次查询需要知道什么，再解释数据结构怎样保留这部分信息。

---
