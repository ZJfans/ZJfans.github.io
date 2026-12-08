// The event log uses logical steps, not measured runtimes.
window.runtimeModels = [
  [
    "Master / Worker",
    "Worker 数量",
    [2, 3, 4],
    (n) => [
      ["Master", "读取配置并创建监听套接字"],
      ...Array.from({ length: +n }, (_, i) => [
        "Worker " + (i + 1),
        "继承监听套接字，注册读事件",
      ]),
      ["Accept", "就绪 Worker 接收连接，其余继续等待"],
    ],
  ],
  [
    "Epoll 就绪队列",
    "就绪连接数",
    [1, 2, 4],
    (n) => [
      ["Interest list", "注册四条连接的 EPOLLIN"],
      ["epoll_wait", "Worker 挂起等待就绪事件"],
      ...Array.from({ length: +n }, (_, i) => [
        "fd " + (10 + i),
        "处理可读数据，读取直到 EAGAIN",
      ]),
      ["Event loop", "返回等待队列"],
    ],
  ],
  [
    "TCP 生命周期",
    "关闭方式",
    ["主动关闭", "对端复位"],
    (v) => [
      ["SYN-SENT", "客户端发起连接"],
      ["SYN-RECEIVED", "服务端回复 SYN + ACK"],
      ["ESTABLISHED", "客户端确认，连接建立"],
      ...(v === "对端复位"
        ? [["CLOSED", "收到 RST，连接被复位"]]
        : [
            ["FIN-WAIT-1", "客户端发送 FIN"],
            ["FIN-WAIT-2", "对端确认 FIN"],
            ["TIME-WAIT", "对端发送 FIN，客户端回复最后一次 ACK"],
            ["CLOSED", "等待 2MSL 后释放连接"],
          ]),
    ],
  ],
  [
    "HTTP 处理阶段",
    "访问策略",
    ["允许", "拒绝"],
    (v) => [
      ["post_read", "读取请求头"],
      ["rewrite", "选择并改写 URI"],
      ["access", "执行访问策略"],
      ...(v === "允许"
        ? [
            ["content", "生成上游响应"],
            ["body_filter", "处理响应体"],
          ]
        : [["403", "访问阶段终止请求"]]),
      ["log", "记录最终状态"],
    ],
  ],
  [
    "Lua 协程",
    "等待事件",
    ["网络可读", "定时器到期"],
    (v) => [
      ["running", "请求协程进入 Lua handler"],
      ["yield", "将等待条件登记到事件循环"],
      ["suspended", "Worker 处理另一请求"],
      ["resume", v + "，恢复挂起协程"],
      ["dead", "handler 执行完成"],
    ],
  ],
  [
    "Cosocket",
    "上游状态",
    ["可读", "超时"],
    (v) => [
      ["connect", "非阻塞建立上游连接"],
      ["send", "发送应用数据"],
      ["receive", "当前无数据，协程让出"],
      [
        v === "可读" ? "EPOLLIN" : "Timer",
        v === "可读" ? "套接字可读" : "读超时触发",
      ],
      ["resume", v === "可读" ? "返回数据给 Lua" : "返回 nil 和 timeout"],
    ],
  ],
  [
    "Upstream 连接池",
    "空闲连接",
    [0, 1, 2],
    (n) => [
      ["Peer", "选择同一目标地址"],
      [+n ? "Reuse" : "Connect", +n ? "取出一条空闲连接" : "建立新 TCP 连接"],
      ["Proxy", "读取完整上游响应"],
      ["Keepalive", "归还连接，当前 Worker 空闲数 " + Math.max(1, +n)],
    ],
  ],
  [
    "多 Worker 配置同步",
    "目标版本",
    [2, 3, 4],
    (v) => [
      ["Control", "发布配置 v" + v],
      ["Shared dict", "原子替换版本标记"],
      ["Worker A", "定时检测，替换局部快照"],
      ["Worker B", "下次轮询切换至 v" + v],
      ["Converged", "新请求使用新配置，在途请求保留原快照"],
    ],
  ],
];
