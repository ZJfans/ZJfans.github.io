const id = document.body.querySelector("main").dataset.zone;
const models = window[id + "Models"];
const byId = (id) => document.getElementById(id);
const menu = byId("topics"),
  parameter = byId("parameter"),
  run = byId("run"),
  step = byId("step"),
  reset = byId("reset");
let topic = 0,
  events = [],
  current = -1,
  timer = 0,
  epoch = 0,
  working = false;
function paint() {
  const event = events[current];
  byId("phase").textContent = event ? event[0] : "等待执行";
  byId("detail").textContent = event
    ? event[1]
    : "选择参数后运行，或逐步观察状态变化。";
  byId("position").textContent = event
    ? current + 1 + " / " + events.length
    : "Ready";
  byId("history").replaceChildren(
    ...events.slice(0, current + 1).map(([a, b]) => {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = a;
      li.append(strong, document.createTextNode(b));
      return li;
    }),
  );
  const samples = {
    playground: [
      "Client,Route,Upstream",
      "Publish,Swap,Request",
      "Pool,Select,Peer",
      "Bucket,Burst,Grant",
      "Circuit,Peer,Result",
      "Authorize,Consent,Token",
      "Header,HMAC,Claims",
      "Upgrade,Tunnel,Close",
      "Hello,Certificate,Finished",
    ],
    ai: [
      "Request,Policy,Model,Response",
      "Estimate,Reserve,Granted",
      "Pool,Select,Completion",
      "SSE,Delta 1,Delta 2,Delta 3,Done",
      "Model A,Retry,Model B",
      "Initialize,tools/list,Result",
      "Agent,tools/call,Result",
    ],
  };
  const idle =
    id === "runtime"
      ? models[topic][3](parameter.value)
      : (samples[id]?.[topic] || "Client,Gateway,Backend")
          .split(",")
          .map((name) => [name, ""]);
  window.drawExhibit(
    byId("diagram"),
    id,
    topic,
    parameter.value,
    events.length ? events : idle,
    current,
  );
  run.textContent = timer ? "暂停" : "运行";
  run.disabled = working;
  step.disabled = working || Boolean(timer);
}
function stop() {
  clearInterval(timer);
  timer = 0;
}
function clearTrace() {
  stop();
  epoch++;
  working = false;
  current = -1;
  events = [];
  paint();
}
function selectTopic(i) {
  topic = i;
  const [name, label, values] = models[i];
  Array.from(menu.children).forEach((b, j) =>
    b.setAttribute("aria-pressed", String(i === j)),
  );
  byId("subject").textContent = name;
  byId("paramLabel").textContent = label;
  parameter.replaceChildren(...values.map((v) => new Option(v, v)));
  byId("mode").textContent =
    id === "architecture" && i === 3 && document.body.dataset.hosting !== "github-pages"
      ? "本地 HTTP 转发"
      : id === "playground" && i === 6
        ? "浏览器密码学验证"
        : "浏览器状态模拟";
  clearTrace();
}
async function start() {
  if (events.length && current < events.length - 1) return true;
  const token = epoch;
  working = true;
  paint();
  let result;
  try {
    result = await models[topic][3](parameter.value);
  } catch {
    result = [["Unavailable", "当前环境无法运行此操作"]];
  }
  if (token !== epoch) return false;
  events = result;
  current = -1;
  working = false;
  return true;
}
function next() {
  current++;
  if (current === events.length - 1) stop();
  paint();
}
run.onclick = async () => {
  if (timer) {
    stop();
    paint();
    return;
  }
  if (!(await start())) return;
  next();
  if (current < events.length - 1) {
    timer = setInterval(next, 760);
    paint();
  }
};
step.onclick = async () => {
  if (await start()) next();
};
reset.onclick = () => {
  window.resetExhibit?.();
  clearTrace();
};
parameter.onchange = clearTrace;
models.forEach(([name], i) => {
  const b = document.createElement("button");
  b.textContent = name;
  b.onclick = () => selectTopic(i);
  menu.append(b);
});
selectTopic(0);
new ResizeObserver(() => paint()).observe(document.querySelector(".dark"));
