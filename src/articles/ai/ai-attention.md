---
id: "ai-attention"
title: "Transformer 的注意力机制：手算一次 Q、K、V"
category: "AI 与 Agent"
kind: "知识文章"
description: "从一句有指代关系的话出发，手算注意力权重，理解因果掩码、多头注意力和下一词预测。"
tags: ["AI", "LLM", "Transformer", "注意力机制"]
aliases: ["Self-Attention", "自注意力", "QKV", "因果掩码", "多头注意力"]
related: ["ai-fundamentals", "ai-sampling", "ai-inference"]
addedAt: "2026-12-21"
reviewedAt: "2026-12-21"
order: 101.1
status: published
quality: complete
sources: ["https://arxiv.org/abs/1706.03762", "https://huggingface.co/docs/transformers/en/cache_explanation"]
technologyVersion: "自回归 Transformer 的因果自注意力，单头数值示例使用浏览器 JavaScript"
---

## 想一想，“它”指的是什么

读两句话。“我把笔记放进文件夹，因为它需要归档。”“我把笔记放进文件夹，因为它有足够的空间。”同一个“它”，读到后文时，你对它的理解可能发生变化。

这里有个容易忽略的时间点。假设分词后两句话到“它”为止的 Token 序列完全相同。对于采用因果掩码、参数固定的模型，在相同位置和确定性计算下，这个位置的表示也相同。等到处理“归档”或“空间”时，后面的位置才有额外线索。**先确定模型当前能看到哪些内容，再解释它能利用什么信息。**

## 从一个位置看整层

在 [AI 基础](?article=ai-fundamentals) 中，Token 被映射为向量。以常见的因果自注意力为例，同一层用三组学出来的线性变换，把每个位置的输入表示分别投影成 Q、K、V。下表只跟踪当前位置 i 怎样读取位置 j。

| 量 | 计算时做什么 | 可以怎样记 |
| --- | --- | --- |
| Query，Qᵢ | 和允许访问的各个 Kⱼ 做点积 | 当前位置在找什么 |
| Key，Kⱼ | 参与计算位置 j 的匹配分数 | 这个位置按什么特征被匹配 |
| Value，Vⱼ | 按权重参与加权求和 | 从这个位置取回什么信息 |

先算 `scoreⱼ = Qᵢ · Kⱼ / √dₖ`，其中 dₖ 是一个头的键向量维度。维度增加时，点积的尺度可能变大，缩放有助于避免 softmax 过早集中到少数位置。再把不可见位置的分数设为负无穷，对这一行做 softmax，最后用权重加权求和 V。详见 [Transformer 原论文第 3.2 节](https://arxiv.org/pdf/1706.03762#page=4)。

**为什么要先遮住未来？** 训练时可以把整句一起送入模型。位置 i 负责预测下一个 Token，如果让它看到 i + 1，就会泄露答案。因果掩码保留当前位置及之前的位置。生成时未来内容还没生成，训练时也要遵守这种可见范围。

## 手算一次，再改掉未来的值

取一个二维的 Query `[√2, 0]` 和一个 Key `[ln(3), 1]`。点积为 `√2 × ln(3) + 0 × 1`，再除以 √2，就得到下表第一行的分数 ln(3)。ln 是自然对数，取指数后会还原为 3。

表里只看 V 的一个分量。数字完全自拟，和上面的中文句子没有一一对应关系。softmax 的做法是对可见位置的分数取指数，再把每一项除以这些指数的总和。

| 位置 | 分数 | 指数 | V 的一个分量 |
| --- | --- | --- | --- |
| 1 | ln(3) | 3 | 8 |
| 2，当前位置 | 0 | 1 | 4 |
| 3，未来 | ln(6) | 被遮住后为 0 | 100 |

在位置 2，分母为 3 + 1。权重依次为 0.75、0.25、0，输出为 `0.75 × 8 + 0.25 × 4 = 7`。如果先算完三个位置的 softmax 再直接清零第三项，剩下两项的权重和会小于 1。

文末练习区已提供下方代码。输入一个整数 1、2 或 3 来选择可见前缀长度，留空默认 2。为了单独观察掩码，实验固定了同一个 Query 对应的分数。

```javascript playground
const visible = Number(stdin.trim() || '2');
if (![1, 2, 3].includes(visible)) throw Error('请输入 1、2 或 3');
const scores = [Math.log(3), 0, Math.log(6)];
const values = [8, 4, 100];

// 在归一化前遮住未来。exp(-Infinity) 恰好是 0。
const masked = scores.map((s, i) => i < visible ? s : -Infinity);
const max = Math.max(...masked);
// 同减最大值能避免指数过大，同时保留各项的比例。
const exp = masked.map(s => Math.exp(s - max));
const sum = exp.reduce((a, b) => a + b, 0);
const weights = exp.map(x => x / sum);
const output = weights.reduce((acc, w, i) => acc + w * values[i], 0);
console.log(weights.map(w => w.toFixed(3)).join(' '));
console.log(output.toFixed(3));
```

默认得到 `0.750 0.250 0.000` 和 `7.000`。输入 3，第三项的权重变为 0.6，输出变为 62.8。把 100 改成 10000，预测一下哪次运行会变化。输入 1 时结果仍是 8，输入 2 时仍是 7，输入 3 时变化才会出现。

## 面试追问

**多头注意力为什么要有多个头？** 各头使用不同投影，可以在不同表示空间中同时聚合信息，再拼接并投影回模型维度。某个头究竟学到了什么，需要进一步分析，不能预先给每个头指定一种语义。

**注意力权重 0.75 能说明答案有 75% 的概率正确吗？** 这里只表示某层某头对一个位置分配了多少权重。经过多头合并、残差连接、前馈网络等计算，最终表示才会被映射到词表。要核验回答，还要对照证据。

**自注意力和 RAG 都在找信息，有什么区别？** [RAG](?article=rag-basics) 的检索环节从外部资料选片段，注意力在本次可见的序列内聚合信息。检索漏掉一篇资料，调高某个位置的权重也无法凭空取回原文。

下一步读 [生成与采样](?article=ai-sampling)，看看同样的 softmax 用在词表上时，分母里有哪些项。
