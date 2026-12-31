(() => {
  const panel = document.querySelector(".simulator");
  const send = document.querySelector("#send");
  const condition = document.querySelector("#condition");
  const output = panel.querySelector(".response");
  const response = panel.querySelector("#outgoing");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const routes = [...panel.querySelectorAll("[data-route]")];
  const label = send.lastChild;
  const counts = {llm: 0, mcp: 0, agent: 0};
  // No credentials or API calls. Traces illustrate the policies in the articles.
  const text = "Content-Type: text/event-stream\n\n";
  const json = value => JSON.stringify(value, null, 2);
  const examples = {
    llm: {
      from: "请求对话模型", via: "检查授权，选择上游", target: "模型服务", to: "逐段返回回答",
      path: "POST /v1/chat/completions",
      note: "连续发两次请求，比较同一个模型名背后的两个上游。",
      request: json({model: "team-chat", stream: true,
        messages: [{role: "user", content: "翻译成英文：订单已发货"}]}),
      choices: ["轮询两个上游", "首段数据前返回 503", "回答中途断开"],
      run(n, mode) {
        const first = 'data: {"choices":[{"delta":{"content":"Your order has"}}]}\n\n';
        const last = 'data: {"choices":[{"delta":{"content":" shipped."}}]}\n\ndata: [DONE]\n\n';
        if (mode === 2) return ["200 OK", "回答中断",
          "A 已送出部分回答，网关不再自动换上游。缺少结束事件，按未完成记录。", text + first + "（连接关闭）"];
        return ["200 OK", "team-chat → " + (mode === 1 ? "A → B" : n % 2 ? "模型 A" : "模型 B"),
          mode === 1 ? "A 在发送正文前返回 503。示例允许重试，由 B 提供完整回答。" :
            "示例使用轮询，两个可用的上游依次处理请求。", text + first + last];
      }
    },
    mcp: {
      from: "调用查单工具", via: "核对权限和参数", target: "订单服务", to: "查询物流信息",
      path: "POST /mcp/orders",
      note: "第一次有查单权限，第二次模拟授权收回。",
      request: json({jsonrpc: "2.0", id: 2, method: "tools/call",
        params: {name: "lookup", arguments: {order_id: "demo-42"}}}),
      choices: ["有查单权限", "调用前收回授权"],
      run(n, mode) {
        if (mode === 1) return ["403 Forbidden", "lookup → 拒绝访问",
          "网关在调用时重新检查了权限，这次没有访问订单服务。", "（请求在网关被拒绝）"];
        return ["200 OK", "lookup → 已到杭州", "调用方有权使用查单工具，网关转发查询并返回结果。",
          json({jsonrpc: "2.0", id: 2, result: {content: [{type: "text", text: "已到杭州"}]}})];
      }
    },
    agent: {
      from: "连接客服会话", via: "查找会话绑定", target: "Agent 服务", to: "保持事件流",
      path: "GET /support/sse",
      note: "第一次建立会话，第二次用同一身份和会话标识重连。",
      request: "Accept: text/event-stream\nX-Conversation-Id: demo-42",
      choices: ["首次连接", "原会话重连"],
      run(n, mode) {
        return ["200 OK", "会话 42 → 实例 A", mode === 1 ?
          "绑定仍有效，网关把重连请求送回了实例 A。对话历史由服务端保存。" :
          "首次连接，网关将这个会话绑定到实例 A。", text + "event: ready\ndata: " +
          JSON.stringify({session: "demo-42", instance: "A"}) + "\n\n"];
      }
    }
  };
  let timer;
  function clearResult() {
    clearTimeout(timer);
    send.disabled = false;
    label.textContent = "发送请求";
    panel.classList.remove("sending", "denied");
    const data = examples[panel.dataset.mode];
    output.textContent = !condition || panel.dataset.mode === "llm" && !condition.selectedIndex ?
      data.note : "发送请求，观察“" + data.choices[condition.selectedIndex] + "”场景下的处理结果。";
    if (response) response.textContent = "发送请求后，响应会显示在这里。";
  }
  function display(route) {
    panel.dataset.mode = route;
    for (const btn of routes) btn.setAttribute("aria-pressed", btn.dataset.route === route);
    const data = examples[route];
    for (const key of ["from", "via", "target", "to", "path"]) {
      panel.querySelector('[data-copy="' + key + '"]').textContent = data[key];
    }
    if (condition) {
      condition.replaceChildren(...data.choices.map((title,i) => new Option(title,i)));
      document.querySelector("#incoming").textContent = data.path + "\n" +
        (route === "agent" ? "" : "Content-Type: application/json\n\n") + data.request;
    } else {
      panel.querySelector(".more").href = "/ai-gateway/?route=" + route + "#demo";
    }
    clearResult();
  }
  if (condition) condition.onchange = clearResult;
  for (const btn of routes) btn.onclick = () => {
    const route = btn.dataset.route;
    if (route === panel.dataset.mode) return;
    display(route);
    if (condition) {
      const url = new URL(location.href);
      url.searchParams.set("route", route);
      history.replaceState(history.state, "", url);
    }
  };
  send.onclick = () => {
    const route = panel.dataset.mode;
    const n = counts[route] + 1;
    const mode = condition ? condition.selectedIndex :
      route === "mcp" ? (n - 1) % 2 : Number(route === "agent" && n > 1);
    const [status, result, detail, body] = examples[route].run(n,mode);
    const blocked = status.startsWith("403");
    panel.classList.toggle("denied", blocked);
    panel.classList.add("sending");
    send.disabled = true;
    label.textContent = "处理中…";
    output.textContent = "网关正在检查请求…";
    if (response) response.textContent = "等待响应…";
    timer = setTimeout(() => {
      counts[route] = n;
      const strong = document.createElement("strong");
      strong.textContent = status + " · " + result;
      output.replaceChildren(strong, document.createTextNode(detail));
      if (response) response.textContent = "HTTP/1.1 " + status + "\n" + body;
      send.disabled = false;
      label.textContent = !condition && route === "agent" ? "模拟重连" : "再次发送";
      panel.classList.remove("sending");
    }, reduced.matches ? 0 : blocked ? 520 : 960);
  };
  const requested = new URL(location.href).searchParams.get("route");
  display(Object.hasOwn(examples, requested) ? requested : "llm");
})();
