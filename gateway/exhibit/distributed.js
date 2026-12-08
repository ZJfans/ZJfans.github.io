function slot(key) {
  let crc = 0;
  const tag = key.match(/\{([^{}]+)\}/);
  for (const byte of new TextEncoder().encode(tag ? tag[1] : key)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc % 16384;
}
window.distributedModels = [
  [
    "Redis 单机",
    "节点状态",
    ["就绪", "宕机"],
    (v) => [
      ["Client", "提交 GET cart"],
      ["Primary", v === "就绪" ? "读取键 cart" : "连接不可用"],
      [
        v === "就绪" ? "Reply" : "Unavailable",
        v === "就绪" ? "返回键值" : "单实例无可提升副本",
      ],
    ],
  ],
  [
    "Redis Sentinel",
    "可用 Sentinel",
    [1, 2, 3],
    (n) => [
      ["Primary", "主节点停止响应"],
      ["Sentinel", "检测主观下线"],
      ...(+n < 2
        ? [["No quorum", "三哨兵中仅一票，停止切换"]]
        : [
            ["Quorum", "至少两票确认客观下线"],
            ["Election", "取得多数派授权"],
            ["Replica", "提升副本为新主节点"],
            ["Client", "重新发现主节点"],
          ]),
    ],
  ],
  [
    "Redis Cluster",
    "键",
    ["cart:{17}", "cart:{42}", "orders:{17}"],
    (k) => {
      const s = slot(k);
      return [
        ["CRC16", k + " 映射到槽 " + s],
        ["Slot map", "查询 16384 槽的归属"],
        [
          "Primary " + (s < 5461 ? "A" : s < 10923 ? "B" : "C"),
          "发送命令给槽所有者",
        ],
        ["Reply", "同一 hash tag 路由到同一槽"],
      ];
    },
  ],
  [
    "Nacos 服务发现",
    "实例 B",
    ["健康", "摘除"],
    (v) => [
      ["Registry", "注册 orders/A 与 orders/B"],
      ["Health", v === "摘除" ? "实例 B 健康检查失败" : "两个实例均可用"],
      ["Subscriber", "订阅者收到可用实例列表"],
      ["Endpoint", v === "摘除" ? "只在 A 上派发请求" : "可在 A 与 B 之间轮询"],
    ],
  ],
  [
    "ZooKeeper 选主",
    "会话",
    ["维持", "过期"],
    (v) => [
      ["Client A", "创建临时顺序节点 001"],
      ["Client B", "创建 002，监听前驱"],
      ["Leader A", "序号最小的节点获得领导权"],
      ...(v === "过期"
        ? [
            ["Session expired", "删除 001，触发 watcher"],
            ["Leader B", "重新读取子节点，002 获选"],
          ]
        : [["Watch", "B 等待前驱变更"]]),
    ],
  ],
  [
    "DNS 解析",
    "缓存",
    ["未命中", "有效", "过期"],
    (v) => [
      ["Stub", "向递归解析器查询 service.example"],
      ["Resolver", "检查缓存有效期"],
      ...(v === "有效"
        ? []
        : [
            ["Root", "返回顶级域的委派"],
            ["TLD", "返回权威服务器地址"],
            ["Authority", "返回地址记录与 TTL"],
          ]),
      ["Answer", v === "有效" ? "直接返回缓存记录" : "缓存并返回地址记录"],
    ],
  ],
  [
    "分布式配置",
    "节点 B",
    ["在线", "断连后恢复"],
    (v) => [
      ["Publisher", "写入配置修订 2"],
      ["Node A", "验证后原子替换快照"],
      ...(v === "在线"
        ? []
        : [
            ["Node B offline", "使用最后一次有效快照"],
            ["Reconnect", "重新拉取最新版本"],
          ]),
      ["Node B", "切换至修订 2"],
    ],
  ],
];
