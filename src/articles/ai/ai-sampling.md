---
id: "ai-sampling"
title: "大模型怎样选下一个 Token？温度、Top-k 与 Top-p"
category: "AI 与 Agent"
kind: "知识文章"
description: "对同一组候选分数做贪心选择和概率采样，手算温度和 Top-p，解释为什么降低随机性仍可能答错。"
tags: ["AI", "LLM", "采样", "生成策略"]
aliases: ["Temperature", "温度参数", "Top-k", "Top-p", "核采样", "贪心解码", "logits"]
related: ["ai-attention", "ai-inference", "ai-evaluation"]
addedAt: "2026-12-21"
reviewedAt: "2026-12-21"
order: 101.2
status: published
quality: complete
sources: ["https://huggingface.co/docs/transformers/en/generation_strategies", "https://huggingface.co/docs/transformers/en/main_classes/text_generation", "https://github.com/huggingface/transformers/blob/main/src/transformers/generation/logits_process.py"]
technologyVersion: "自回归文本生成的常见解码策略，手算示例不依赖具体服务的默认参数"
---

## 同一个问题，为什么有时会得到不同回答

假设你在给文章生成标签，系统这一步有三个候选 A、B、C。为了便于计算，假定每个标签只占一个 Token，三个候选组成整个词表。真实分词可能把标签拆成多个 Token。

模型最后一层的表示经过输出投影，为词表中的每个候选产生一个原始分数，称为 **logit**。分数可以是负数，也无需相加等于 1。softmax 把它们变成概率。上一节的[注意力](?article=ai-attention)在可见位置之间分配权重，这里则在候选 Token 之间分配概率。

每选出一个 Token，就把它接到已有前缀后继续预测。即使初始输入相同，只要某一步抽中了不同候选，后面的条件也随之改变。[生成策略说明](https://huggingface.co/docs/transformers/en/generation_strategies)

## 先分清选最大和按概率抽取

假定 A、B、C 的概率是 60%、30%、10%。

| 方法 | 这一步的结果 | 改变了什么 |
| --- | --- | --- |
| 贪心解码 | 选 A | 每步取分数最高项 |
| 按原分布采样 | A、B、C 都有机会 | 按概率抽取一次 |
| Top-k 取 2 后采样 | 留 A、B，概率约 66.7%、33.3% | 按数量截断候选 |
| Top-p 取 0.95 后采样 | 留 A、B、C | 前两项合计只有 90%，还需加入 C |

Top-p 按概率从高到低累加，**使总和首次达到或超过阈值的那一项也要保留**。例如设为 0.75，要保留 A 和 B，再除以保留项的总概率 0.9。换一组分布 90%、6%、4%，同样的 0.75 就只保留 A。实际服务的可用参数和组合顺序要看实现。[参数定义](https://huggingface.co/docs/transformers/en/main_classes/text_generation)

## 温度如何改变分布

对正温度 T，计算 `softmax(logits / T)`。用 `ln(6)、ln(3)、ln(1)` 作为原始分数。T 为 1 时，取指数后是 6、3、1。T 为 0.5 时，对数分数乘以 2，取指数后变为 36、9、1。A 的概率从 60% 增到约 78.3%，B 和 C 仍有机会被选中。

正温度不会改变这三个候选的先后顺序。若一直用贪心选择，单独改变正温度不会改变本例的结果。公式不能直接除以 0，想做确定的手算对照就直接取最大项。[温度处理实现](https://github.com/huggingface/transformers/blob/main/src/transformers/generation/logits_process.py)

## 动手控制一次抽样

文末练习输入依次填写温度、Top-p 和随机数 u，用空格分开。这里用你给定的 u 替代随机数发生器，方便重复实验。候选已经按分数降序排好，实验先调温度，再做 Top-p。

```javascript playground
const args = (stdin.trim() || '1 0.75 0.8').split(/\s+/).map(Number);
const [temperature, p, u] = args;
if (args.length !== 3 || !args.every(Number.isFinite)
    || temperature <= 0 || p <= 0 || p > 1 || u < 0 || u >= 1) {
  throw Error('需要正温度、0 < p ≤ 1 和 0 ≤ u < 1');
}
const tokens = ['A', 'B', 'C'];
const logits = [6, 3, 1].map(Math.log);
const weights = logits.map(x => Math.exp((x - logits[0]) / temperature));
const total = weights.reduce((a, b) => a + b, 0);

// 累加到阈值，保留跨过阈值的候选。
let kept = 0, mass = 0;
while (kept < weights.length && mass < p * total) {
  mass += weights[kept++];
}
const probs = weights.slice(0, kept).map(w => w / mass);
// 在累计概率轴上定位 u。最后一项兜住浮点舍入误差。
let index = 0, end = probs[0];
while (index + 1 < kept && u >= end) end += probs[++index];
console.log(probs.map((x, i) => tokens[i] + '=' + x.toFixed(3)).join(' '));
console.log(tokens[index]);
```

| 练习输入 | 抽中 | 先预测再核对 |
| --- | --- | --- |
| `1 0.75 0.8` | B | A 占前 2/3，0.8 落在 B 的区间 |
| `0.5 0.75 0.8` | A | A 单独超过 75%，截断后只剩 A |
| `1 1 0.95` | C | 全部保留，最后 10% 属于 C |

## 面试追问

**每步都取最大值，整句概率也最高吗？** 假设只有两步，第一步 A 和 B 各为 0.6、0.4。选 A 后最好的下一步概率为 0.5，选 B 后为 0.9。贪心得到 0.6 × 0.5 = 0.30，另一条路径却有 0.4 × 0.9 = 0.36。

**降低温度能解决幻觉吗？** 假如给文章打标签时 A 就是错误标签，降低温度反而让它更常出现。先核对输入资料和允许的标签集合，再用[固定评估集](?article=ai-evaluation)对比错误率、格式失败率和重复运行的波动。

**Top-k 和知识库里的 k 一样吗？** 生成时筛的是候选 Token，检索时筛的是资料片段。遇到漏引资料，先看检索结果和实际送入的上下文。

继续阅读 [大模型推理与首字延迟](?article=ai-inference)，分析每次选完 Token 后哪些计算还能复用。
