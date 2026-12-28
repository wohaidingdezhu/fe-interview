export type LearningPathDefinition = {
  id: string; subject: string; title: string; description: string;
  steps: readonly { key: string; stage: string; goal: string }[];
};

export const networkPath: LearningPathDefinition = {
  id: 'home-network', subject: '网络知识', title: '网络知识',
  description: '从一张家庭网络图出发，依次排查手机看不到监控、电视播放卡顿和电脑有线降速三个问题。',
  steps: [
    { key: 'a:network-basics', stage: '画出网络拓扑', goal: '区分局域网和外网，判断两台设备通信是否需要经过网关。' },
    { key: 'a:network-monitoring', stage: '定位监控故障', goal: '沿本地录像和远程预览两条链路，解释为什么能 Ping 通却没有画面。' },
    { key: 'a:network-media', stage: '排查影音卡顿', goal: '对比文件共享、直接播放和转码，用局域网测速区分网络与解码瓶颈。' },
    { key: 'a:network-repair', stage: '验证物理链路', goal: '读懂协商速率和错误计数，用分段替换法定位千兆降到百兆的原因。' },
  ],
};

export const learningPaths: readonly LearningPathDefinition[] = [{
  id: 'react-basics', subject: 'React', title: 'React 基础学习路径',
  description: '适合已经接触 JavaScript、想理清 React 状态与 Hooks 的你。用题目、原理笔记与代码实践串起关键概念。',
  steps: [
    { key: 'q:206', stage: '建立基础', goal: '区分 props 与 state，理解组件的数据从哪里来。' },
    { key: 'a:react-state', stage: '理解状态快照', goal: '对照连续更新示例，解释当前回调为什么仍读到旧状态。' },
    { key: 'a:closure', stage: '补齐闭包知识', goal: '用计数器示例理解变量绑定，再联系每次渲染产生的回调。' },
    { key: 'q:204', stage: '认识 Hooks', goal: '了解 Hooks 解决的问题，以及使用时需要遵守的规则。' },
    { key: 'q:226', stage: '管理副作用', goal: '结合示例检查依赖与清理，理解何时需要重新同步。' },
    { key: 'q:227', stage: '组织复用逻辑', goal: '区分复用逻辑和共享状态，理解自定义 Hook 的职责。' },
    { key: 'a:use-persist-fn', stage: '动手验证回调', goal: '按文中的验证方法检查函数引用、最新状态和使用边界。' },
  ],
}, {
  id: 'ai-basics', subject: 'AI', title: 'AI 应用学习路径',
  description: '从模型怎样读取上下文、选择下一个 Token，到排查首字延迟。再用资料库问答练习检索、工具调用和效果评估。所有练习都能离线计算，无需模型密钥。',
  steps: [
    { key: 'a:ai-fundamentals', stage: '理解模型输出', goal: '区分 Token、向量和上下文，运行输出校验示例，检查无效来源和空摘要。' },
    { key: 'a:ai-attention', stage: '手算注意力', goal: '用 Q、K、V 算出加权和，修改未来位置的值，验证因果掩码的效果。' },
    { key: 'a:ai-sampling', stage: '选择下一个 Token', goal: '固定随机数，改变温度和 Top-p，解释候选集合和抽样结果的变化。' },
    { key: 'a:ai-inference', stage: '定位生成延迟', goal: '跟踪 KV Cache 如何复用历史，比较总耗时相同的两次请求，算出首 Token 延迟和后续平均间隔。' },
    { key: 'a:rag-basics', stage: '让回答有据可查', goal: '用固定资料和问题做练习，分别判断检索有没有找到依据、回答有没有正确使用依据。' },
    { key: 'a:ai-agent-basics', stage: '设计工具执行边界', goal: '区分工具请求、执行结果和任务完成，写出超时或结果未知时的处理步骤。' },
    { key: 'a:ai-evaluation', stage: '验证应用改动', goal: '运行关键词规则的反例，为一个场景写出样例、失败条件与回归检查。' },
  ],
}, {
  id: 'od-intervals', subject: '华为 OD', title: '华为 OD 机试 · 区间题学习路径',
  description: '从读入数据到判断资源超限。每题先写出能推翻错误解法的例子，再用练习区验证。最后用同一组任务比较数量、收益和机器分配。',
  steps: [
    { key: 'q:440', stage: '跑通输入输出', goal: '选择 JavaScript，运行浏览器版示例。把输入拆成多行，确认 2、-1、4 的和仍为 5。' },
    { key: 'q:442', stage: '判断窗口能否收缩', goal: '先用非负数组解释左端为什么可以丢弃，再用 4、-2 和上限 3 找出反例。' },
    { key: 'q:443', stage: '画出前缀下标', goal: '手算包含首项和末项的区间，解释为什么右端下标要加 1。' },
    { key: 'q:451', stage: '数清重复前缀', goal: '目标为 0 时，两个 0 能组成几个非空区间？先算再运行，对比先查和先登记的区别。' },
    { key: 'q:466', stage: '寻找最早起点', goal: '回到第 2 步的反例。列出前缀和及前缀最大值，判断哪一列能直接用于二分。' },
    { key: 'q:467', stage: '寻找最短区间', goal: '分别解释队首达标和队尾被淘汰的原因，用连续三个起点都达标的例子验证。' },
    { key: 'q:468', stage: '处理过期下标', goal: '把求最大值改成求最小值，用重复采样检查相等元素和过期下标。' },
    { key: 'q:469', stage: '批量修改负载', goal: '写出差分数组，检查覆盖最后一台服务器、只修改一台和减少负载三种情况。' },
    { key: 'q:470', stage: '合并同一时刻的事件', goal: '先预测相邻任务交接时的占用量，再计算首次峰值。把结束时刻改大，观察空间需求。' },
    { key: 'q:471', stage: '综合练习 · 峰值时长', goal: '沿用上一步的任务，先画时间轴。验证分散的峰值时段能累加，且新峰值会清除旧时长。' },
    { key: 'q:472', stage: '综合练习 · 首次超限', goal: '给出二分判定成立的理由，再构造一条撤销指令，解释为什么允许负增量后要重新选算法。' },
    { key: 'q:473', stage: '进阶 · 树状数组', goal: '把差分更新和单点查询穿插起来。画出查询第 5 个仓库时用到的两个区间，检查右端点的撤销位置。' },
    { key: 'q:474', stage: '进阶 · 线段树', goal: '回到首次超限的反例。先手算每次操作后的最大偏差，再解释整段更新后只修改一台时为什么要下传标记。' },
    { key: 'q:448', stage: '调度 · 数量最多', goal: '先忽略价格，选出能完成的最多任务。解释为什么可以把最优方案的第一单换成最早结束的任务。' },
    { key: 'q:475', stage: '调度 · 收益最高', goal: '给上一步的任务加上价格，找出两种贪心的反例。画出兼容前缀，倒推最优方案的原始编号。' },
    { key: 'q:476', stage: '调度 · 最多接 K 单', goal: '只留两个名额，从不限单方案中删一单试试。对照手算表解释选中一单时为什么要读上一行。' },
    { key: 'q:477', stage: '调度 · 恰好接 K 单', goal: '把最多接两单改成必须接两单，用一个亏损订单检查初值，再倒推任务编号。' },
    { key: 'q:478', stage: '调度 · 最少机器', goal: '现在 7 单都要做。手算时刻 4 的释放和分配顺序，用峰值并发证明机器数已经最少。' },
  ],
}, networkPath];

export const findLearningPath = (id: string | null) => learningPaths.find(path => path.id === id);
export const learningPathHref = (path: LearningPathDefinition) => `?view=learning&path=${path.id}`;
