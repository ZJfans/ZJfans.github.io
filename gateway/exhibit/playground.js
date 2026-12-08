const peers = ["orders-a", "orders-b", "orders-c"];
const initialPolicy = () => ({
  sequence: 0,
  revision: 1,
  target: "orders-a",
  bucket: 3,
  refill: Date.now(),
  failures: 0,
  openUntil: 0,
});
const laboratory = initialPolicy();
window.resetExhibit = () => Object.assign(laboratory, initialPolicy());
function refill() {
  const now = Date.now(),
    units = Math.floor((now - laboratory.refill) / 4000);
  laboratory.bucket = Math.min(3, laboratory.bucket + units);
  laboratory.refill += units * 4000;
}
async function jwtFixture(condition) {
  const encode = (v) =>
    btoa(JSON.stringify(v))
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
  const key = await crypto.subtle.generateKey(
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    aud: "orders",
    exp: now + (condition === "已过期" ? -1 : 60),
  };
  const header = encode({ alg: "HS256", typ: "JWT" });
  const bytes = new TextEncoder();
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    bytes.encode(header + "." + encode(payload)),
  );
  if (condition === "篡改") payload.aud = "admin";
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    signature,
    bytes.encode(header + "." + encode(payload)),
  );
  return [
    ["Header", "限定签名算法 HS256"],
    ["HMAC", valid ? "Web Crypto 签名匹配" : "签名不匹配"],
    ...(valid
      ? [["Claims", payload.exp > now ? "exp 与 aud 有效" : "exp 已过期"]]
      : []),
    [
      valid && payload.exp > now ? "200 OK" : "401 Unauthorized",
      "使用浏览器临时密钥和样本声明",
    ],
  ];
}
async function oauthFixture(decision) {
  const base64url = (buffer) =>
    btoa(String.fromCharCode(...new Uint8Array(buffer)))
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
  const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = async (str) =>
    base64url(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)),
    );
  const state = random(),
    verifier = random(),
    challenge = await digest(verifier);
  const trace = [
    [
      "Authorize",
      "生成 state 与 S256 challenge " + challenge.slice(0, 12) + "…",
    ],
    ["Consent", "用户" + (decision === "拒绝" ? "拒绝" : "同意") + "授权"],
  ];
  if (decision === "拒绝") return [...trace, ["access_denied", "未生成授权码"]];
  const callback = {
    state: decision === "state 不匹配" ? random() : state,
    code: random(),
  };
  if (callback.state !== state)
    return [...trace, ["Invalid state", "回调校验失败，放弃令牌交换"]];
  const grants = new Map([[callback.code, challenge]]);
  trace.push(["Callback", "校验 state 并提取一次性授权码"]);
  if (grants.get(callback.code) !== (await digest(verifier)))
    return [...trace, ["invalid_grant", "PKCE 校验失败"]];
  grants.delete(callback.code);
  return [
    ...trace,
    ["Token", "授权码已消费，PKCE S256 校验通过"],
    ["Resource", "样本资源接受本次授权"],
  ];
}
window.playgroundModels = [
  [
    "HTTP 请求代理",
    "请求路径",
    ["/orders", "/missing"],
    (v) => [
      ["Client", "GET " + v],
      ["Route", v === "/orders" ? "匹配订单服务" : "没有匹配路由"],
      ...(v === "/orders"
        ? [
            ["Upstream", "转发 GET /orders"],
            ["200 OK", "上游响应返回客户端"],
          ]
        : [["404", "在网关结束请求"]]),
    ],
  ],
  [
    "动态路由与热更新",
    "发布目标",
    peers,
    (v) => {
      const prev = laboratory.target;
      const rev = ++laboratory.revision;
      laboratory.target = v;
      return [
        ["In flight", "在途请求固定旧目标 " + prev],
        ["Publish", "提交配置 v" + rev],
        ["Swap", "原子替换路由表"],
        ["New request", "新请求派发至 " + v],
      ];
    },
  ],
  [
    "负载均衡",
    "可用实例",
    [2, 3],
    (n) => {
      let i = laboratory.sequence++ % +n;
      return [
        ["Registry", "候选 " + peers.slice(0, +n).join(", ")],
        ["Round robin", "使用轮询游标 " + i],
        ["Peer", peers[i]],
        ["200 OK", "下次请求推进游标"],
      ];
    },
  ],
  [
    "令牌桶限流",
    "突发请求",
    [1, 3, 5],
    (n) => {
      refill();
      let a = Math.min(+n, laboratory.bucket);
      laboratory.bucket -= a;
      return [
        ["Bucket", "容量 3，每 4 秒补充 1 个令牌"],
        ["Burst", "同时到达 " + n + " 个请求"],
        ["Granted", "允许 " + a + " 个，剩余 " + laboratory.bucket],
        ["429", "拒绝 " + (+n - a) + " 个请求"],
      ];
    },
  ],
  [
    "熔断器",
    "上游结果",
    ["失败", "成功"],
    (v) => {
      let t = Date.now();
      if (t < laboratory.openUntil)
        return [
          [
            "Open",
            "熔断窗口尚余 " +
              Math.ceil((laboratory.openUntil - t) / 1000) +
              " 秒",
          ],
          ["503", "快速拒绝，未访问上游"],
        ];
      let probe = laboratory.openUntil > 0;
      laboratory.failures = v === "失败" ? laboratory.failures + 1 : 0;
      laboratory.openUntil = laboratory.failures >= 2 ? t + 8000 : 0;
      return [
        [
          probe ? "Half-open" : "Closed",
          "放行" + (probe ? "探测" : "当前") + "请求",
        ],
        ["Peer", v],
        [
          "Circuit",
          laboratory.openUntil
            ? "连续失败达到阈值，打开 8 秒"
            : "连续失败 " + laboratory.failures,
        ],
      ];
    },
  ],
  ["OAuth2 授权码", "回调条件", ["同意", "拒绝", "state 不匹配"], oauthFixture],
  ["JWT 校验", "令牌状态", ["有效", "已过期", "篡改"], jwtFixture],
  [
    "WebSocket 转发",
    "握手头",
    ["Upgrade: websocket", "缺少 Upgrade"],
    (v) => [
      ["Client", "发起 HTTP/1.1 握手"],
      ["Proxy", "检查并转发逐跳升级头"],
      ...(v.startsWith("Upgrade")
        ? [
            ["101", "上游同意切换协议"],
            ["Tunnel", "双向转发消息帧"],
            ["Close", "交换关闭帧"],
          ]
        : [["400", "此端点要求 WebSocket 升级"]]),
    ],
  ],
  [
    "TLS 1.3",
    "证书状态",
    ["受信任", "主机名不匹配", "过期"],
    (v) => [
      ["ClientHello", "协商密钥组并发送 SNI"],
      ["ServerHello", "导出握手流量密钥"],
      ["Certificate", "检查证书链、有效期与 SAN"],
      ...(v === "受信任"
        ? [
            ["Finished", "验证握手记录的完整性"],
            ["Application", "传输加密 HTTP 数据"],
          ]
        : [["Alert", v + "，中止 TLS 握手"]]),
    ],
  ],
];
