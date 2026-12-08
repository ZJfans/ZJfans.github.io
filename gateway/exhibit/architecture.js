const pagesHosting = document.body.dataset.hosting === "github-pages";

window.architectureModels = [
  [
    "请求转发",
    "后端实例",
    ["orders-a", "orders-b"],
    (v) => [
      ["Client", "GET /orders"],
      ["Gateway cluster", "负载均衡器选中网关实例"],
      ["Data plane", "从当前配置快照匹配 /orders"],
      ["Service cache", "读取发现缓存中的健康地址"],
      ["Backend", v + " 处理请求"],
      ["Client", "沿原连接返回 200"],
    ],
  ],
  [
    "控制面下发",
    "配置校验",
    ["通过", "失败"],
    (v) => [
      ["Control plane", "接收候选配置 v2"],
      ["Validate", "校验路由目标与格式"],
      ...(v === "通过"
        ? [
            ["Distribute", "推送至集群实例"],
            ["Data plane", "原子替换快照"],
            ["Request", "新请求使用 v2"],
          ]
        : [["Reject", "保留有效配置 v1"]]),
    ],
  ],
  [
    "服务发现",
    "实例变更",
    ["加入", "下线"],
    (v) => [
      ["Registry", "orders-b " + v],
      ["Watcher", "收到端点集合变更"],
      ["Cluster", "更新本地负载均衡候选"],
      [
        "Upstream",
        v === "加入" ? "新实例可接收流量" : "后续请求跳过已下线实例",
      ],
    ],
  ],
  [
    pagesHosting ? "HTTP 转发演示" : "本地 HTTP 链路",
    "固定路由",
    ["/api/orders"],
    async () => {
      if (pagesHosting) {
        return [
          ["Client", "模拟发送 GET /api/orders"],
          ["Gateway", "匹配固定路由并转发到 /fixture/orders"],
          ["Fixture", '{"service":"orders","orders":[]}'],
          ["HTTP 200", "模拟响应返回客户端"],
        ];
      }
      try {
        const r = await fetch("/api/orders", { cache: "no-store" });
        if (!r.ok) throw Error();
        const data = await r.json();
        if (data.upstream?.service !== "orders") throw Error();
        return [
          ["Client", "GET /api/orders"],
          ["Gateway", "网关已转发到固定上游 /fixture/orders"],
          ["Fixture", JSON.stringify(data.upstream)],
          ["HTTP " + r.status, "浏览器收到本地服务响应"],
        ];
      } catch {
        return [["Offline", "启动项目自带的本地服务后可执行真实 HTTP 转发"]];
      }
    },
  ],
];
