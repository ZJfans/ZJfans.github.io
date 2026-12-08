const modelPool = ["model-a", "model-b"];
let cursor = 0,
  remaining = 16;
let windowStart = Date.now();
window.resetExhibit = () => {
  cursor = 0;
  remaining = 16;
  windowStart = Date.now();
};
const tool = {
  name: "lookup_route",
  inputSchema: {
    type: "object",
    properties: { path: { type: "string" } },
    required: ["path"],
  },
};
function callTool(path) {
  return path === "/orders" ? "orders-service" : "route not found";
}
function dispatch(request) {
  const response = { jsonrpc: "2.0", id: request.id };
  if (request.method === "tools/list")
    return { ...response, result: { tools: [tool] } };
  if (request.method !== "tools/call")
    return {
      ...response,
      error: { code: -32601, message: "Method not found" },
    };
  const params = request.params;
  if (params?.name !== tool.name || typeof params.arguments?.path !== "string")
    return { ...response, error: { code: -32602, message: "Invalid params" } };
  const value = callTool(params.arguments.path);
  return {
    ...response,
    result: {
      content: [{ type: "text", text: value }],
      isError: value === "route not found",
    },
  };
}
function discover(method) {
  const request = {
    jsonrpc: "2.0",
    id: 1,
    method: method === "未知方法" ? "example/unknown" : method,
  };
  const response = dispatch(request);
  return [
    ["Initialize", "协商协议版本与 tools 能力"],
    ["Initialized", "客户端确认初始化"],
    ["JSON-RPC", JSON.stringify(request)],
    [response.error ? "Error" : "Result", JSON.stringify(response)],
  ];
}
function invoke(path) {
  const request = {
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: {
      name: tool.name,
      arguments: path === "缺少 path" ? {} : { path },
    },
  };
  const response = dispatch(request);
  return [
    ["Agent", "模型建议调用 lookup_route"],
    ["Host", "放行已登记工具"],
    ["tools/call", JSON.stringify(request)],
    [response.error ? "Invalid params" : "Result", JSON.stringify(response)],
    [
      "Agent",
      response.error ? "处理工具参数错误" : "读取工具返回的内容与错误状态",
    ],
  ];
}
window.aiModels = [
  [
    "多模型动态路由",
    "请求能力",
    ["文本", "视觉"],
    (v) => [
      ["Request", "读取请求能力 " + v],
      ["Policy", v === "视觉" ? "筛选支持图像的候选" : "筛选文本模型"],
      ["Model", v === "视觉" ? "vision-model" : "text-model"],
      ["Response", "返回选定模型的模拟响应"],
    ],
  ],
  [
    "Token 限流",
    "请求 token 数",
    [4, 8, 12, "重置为 16"],
    (n) => {
      if (Date.now() - windowStart >= 30000) {
        remaining = 16;
        windowStart = Date.now();
      }
      if (n === "重置为 16") {
        windowStart = Date.now();
        remaining = 16;
        return [["Quota", "恢复演示配额 16"]];
      }
      let ok = remaining >= +n;
      if (ok) remaining -= +n;
      return [
        ["Estimate", "输入显式模拟 token 数 " + n],
        ["Reserve", ok ? "预留成功" : "配额不足"],
        [
          ok ? "Granted" : "429",
          "本窗口剩余 " +
            remaining +
            " token，" +
            Math.ceil((30000 - (Date.now() - windowStart)) / 1000) +
            " 秒后补充",
        ],
      ];
    },
  ],
  [
    "模型负载均衡",
    "可用副本",
    [1, 2],
    (n) => {
      let id = modelPool[cursor++ % +n];
      return [
        ["Pool", "可用副本 " + n],
        ["Select", id],
        ["Completion", "由 " + id + " 完成生成"],
      ];
    },
  ],
  [
    "流式响应",
    "输出语言",
    ["中文", "English"],
    (v) => [
      ["SSE", "打开 text/event-stream"],
      ...(v === "中文"
        ? ["网关", "选择", "上游"]
        : ["Gateway", " selects", " upstream"]
      ).map((c, i) => ["Delta " + (i + 1), c]),
      ["Done", "流结束，每个 delta 可含多个 token"],
    ],
  ],
  [
    "模型故障转移",
    "故障时点",
    ["首字节前", "输出开始后"],
    (v) => [
      ["Model A", "开始推理"],
      ["Disconnect", v + "连接断开"],
      ...(v === "首字节前"
        ? [
            ["Retry", "在重试预算内选择模型 B"],
            ["Model B", "完成请求"],
          ]
        : [["Interrupted", "已向客户端输出，结束流并报告中断"]]),
    ],
  ],
  ["MCP 工具发现", "方法", ["tools/list", "未知方法"], discover],
  ["Agent 工具调用", "工具参数", ["/orders", "/missing", "缺少 path"], invoke],
];
