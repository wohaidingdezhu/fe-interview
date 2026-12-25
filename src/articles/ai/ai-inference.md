---
id: "ai-inference"
title: "大模型推理为什么慢？从 KV Cache 到首字延迟"
category: "AI 与 Agent"
kind: "知识文章"
description: "拆解预填充、逐步解码和 KV Cache，计算首 Token 延迟与后续平均间隔，定位聊天页面的等待时间。"
tags: ["AI", "LLM", "推理", "性能优化"]
aliases: ["KV Cache", "KV缓存", "首字延迟", "TTFT", "TPOT", "Prefill", "Decode", "流式输出"]
related: ["ai-attention", "ai-sampling", "rag-basics"]
addedAt: "2026-12-21"
reviewedAt: "2026-12-21"
order: 101.3
status: published
quality: complete
sources: ["https://huggingface.co/docs/transformers/en/cache_explanation", "https://docs.nvidia.com/nim/benchmarking/llm/metrics"]
technologyVersion: "自回归 Transformer 增量推理，使用自拟的单请求 Token 时间记录"
---

## 两个都要等 900 毫秒的回答

假设用户点击“总结这篇笔记”，两次请求都输出 7 个 Token，在第 900 毫秒收到最后一个。客户端在第 300 毫秒收到 A 的第一个 Token，第 780 毫秒才收到 B 的第一个 Token。哪个更快？

要回答这个问题，先分开记录**等多久才开始**和**开始以后多快**。前者影响用户盯着空白界面的时间，后者影响阅读能否跟上。文中的数字是教学用的时间记录，和具体模型或设备无关。

## 从点击发送到第二个 Token

1. **请求准备**。应用可能要查资料、拼接提示词、发送请求，服务端还可能排队。这些步骤都会占用首个输出到达前的时间。
2. **预填充（Prefill）**。模型处理已知的输入序列。在因果掩码下，同一层的多个输入位置可以并行计算。最后一个位置的输出可用于选出首个新 Token。
3. **解码（Decode）**。把刚选出的 Token 作为下一次计算的输入，结合已缓存的历史信息预测再下一个。常规自回归生成需要依次决定后续内容。
4. **展示**。服务端分批发送，浏览器解析事件、更新状态并绘制文本。收到响应头、收到有效内容、用户看到首段文字可能是三个不同时刻。

## KV Cache 究竟存了什么

回想[注意力练习](?article=ai-attention)。同一段前缀在普通因果自注意力中看不到未来。追加新 Token 时，旧位置在各层算出的 Key 和 Value 可以继续使用。当前 Query 仍要与可见的 Key 计算权重，再汇总相应的 Value。[缓存原理](https://huggingface.co/docs/transformers/en/cache_explanation)

假设提示词占 3 个 Token。预填充后每层已经有 3 组 K、V，并可以选出第 4 个 Token。把第 4 个送回模型时，计算它自己的 Q、K、V，把新 K、V 接到缓存中。此时第 4 个位置的 Q 可以读取 4 个位置的信息，预测第 5 个 Token。旧位置的 Q 已完成各自的计算，这一步不需要保存它们来做新查询。

**代价在哪里？** 在保留全部历史的常规注意力中，缓存随序列变长，读取历史也要花时间。以单条序列、各层配置相同、没有压缩或共享为例，K 和 V 的数据量可以用下面的乘法估算。

```text
2 × 层数 × 已缓存 Token 数 × 每层 KV 头数 × 每头维度 × 每个数的字节数
```

例如 32 层、4096 个位置、8 个 KV 头、每头 128 维、每个数 2 字节，得到 536870912 字节，即 512 MiB。这里要数 KV 头，多个查询头可能共享一组 K、V。这个估算只含缓存数据，模型权重、其他张量和运行时分配开销另计。

## 动手计算首个输出和后续速度

为统一口径，这里假设从请求发出时开始计时，客户端知道第一个和最后一个输出 Token 的到达时间，且无需等待额外的结束事件。**TTFT** 是第一个 Token 到达前的耗时。**TPOT** 在本练习中取第一个到最后一个 Token 之间的平均间隔。[指标定义与不同统计口径](https://docs.nvidia.com/nim/benchmarking/llm/metrics)

在文末练习区依次输入首个到达时间、最后到达时间和输出 Token 数，时间单位为毫秒。只统计成功且至少有一个输出 Token 的请求。

```javascript playground
const args = (stdin.trim() || '300 900 7').split(/\s+/).map(Number);
const [first, last, count] = args;
if (args.length !== 3 || !args.every(Number.isFinite)
    || first < 0 || last < first || !Number.isSafeInteger(count)
    || count < 1 || (count === 1 && first !== last)) {
  throw Error('请核对首末时间和输出 Token 数');
}
// 7 个 Token 之间只有 6 段间隔。单个 Token 没有可统计的间隔。
const interval = count === 1 ? '无可用间隔' : ((last - first) / (count - 1)).toFixed(1) + ' ms';
console.log('TTFT ' + first + ' ms');
console.log('TPOT ' + interval);
```

| 练习输入 | TTFT | TPOT | 可以得出的结论 |
| --- | --- | --- | --- |
| `300 900 7` | 300 ms | 100 ms | A 较早开始 |
| `780 900 7` | 780 ms | 20 ms | B 开始较晚，后续平均间隔更短 |
| `300 300 1` | 300 ms | 无可用间隔 | 单个输出无法估计持续生成速度 |

**再想一步**。时间序列 `300、400、500、600、700、800、900` 和 `300、310、320、330、340、350、900` 算出相同的平均间隔。后者最后一次停了 550 毫秒。若用户反映“写到一半卡住”，还应查看间隔分布、最长停顿和页面渲染耗时。

## 前端面试怎么排查

**浏览器能直接统计 Token 数吗？** 一段网络数据可能只包含半条事件，一条事件也可能带多个 Token 或仅含元数据。缺少可靠的 Token 计数时，记录首段非空文本到达、首次可见更新、后续文本批次间隔和结束时间，明确标成页面指标。不要把网络分块次数或字符串长度填进上面的 Token 数。

**加了 RAG 后，首段文字出现得更晚，应该删掉一半资料吗？** 先分别记录检索耗时、输入 Token 数、排队及预填充耗时、客户端收到内容到显示的耗时。用同一组问题比较精简资料前后的首段延迟和证据覆盖率。若耗时主要来自检索，优先查检索链路。

**打开流式输出会让模型算得更快吗？** 流式展示允许用户更早看到部分结果。要判断计算是否变快，还得固定输入和输出规模，对照服务端耗时。KV Cache、应用保存的聊天记录和已生成答案的缓存也要分开看，各自复用的是中间张量、历史消息和最终文本。

下一步读 [RAG](?article=rag-basics)，练习怎样选出有用的资料，再比较效果和等待时间。
