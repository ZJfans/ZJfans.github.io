// Diagram nodes reference logical actors, independently of the number of events.
const ns = "http://www.w3.org/2000/svg";
function svgNode(tag, attrs = {}, label) {
  const el = document.createElementNS(ns, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  if (label !== undefined) el.textContent = label;
  return el;
}
function mapGraph(id, topic, value) {
  if (id === "architecture")
    return {
      names: [
        "Client",
        "Gateway A",
        "Gateway B",
        "Control",
        "Registry",
        "orders-a",
        "orders-b",
      ],
      xy: [
        [8, 48],
        [38, 32],
        [38, 66],
        [32, 5],
        [68, 5],
        [81, 32],
        [81, 66],
      ],
      edges: [
        [0, 1],
        [0, 2],
        [3, 1],
        [3, 2],
        [4, 1],
        [4, 2],
        [1, 5],
        [1, 6],
        [2, 5],
        [2, 6],
      ],
      active:
        topic === 0
          ? [0, 1, 1, 1, value === "orders-b" ? 6 : 5, 0]
          : topic === 1
            ? [3, 3, 3, 1, 1]
            : topic === 2
              ? [4, 4, 1, 5]
              : [0, 1, 5, 0],
    };
  const graphs = [
    [["Client", "Redis"], [[0, 1]], [0, 1, 0]],
    [
      ["Primary", "Replica", "S1", "S2", "S3", "Client"],
      [
        [0, 1],
        [0, 2],
        [0, 3],
        [0, 4],
        [1, 2],
        [1, 5],
      ],
      [0, 2, 3, 4, 1, 5],
    ],
    [
      ["Client", "Slot map", "Shard A", "Shard B", "Shard C"],
      [
        [0, 1],
        [1, 2],
        [1, 3],
        [1, 4],
      ],
      [0, 1, 2, 0],
    ],
    [
      ["Registry", "Instance A", "Instance B", "Subscriber"],
      [
        [1, 0],
        [2, 0],
        [0, 3],
        [3, 1],
        [3, 2],
      ],
      [0, 2, 3, 1],
    ],
    [
      ["Client A", "Client B", "ZooKeeper", "001", "002"],
      [
        [0, 3],
        [1, 4],
        [2, 3],
        [2, 4],
        [1, 3],
      ],
      [0, 1, 3, 2, 4],
    ],
    [
      ["Stub", "Resolver", "Root", "TLD", "Authority"],
      [
        [0, 1],
        [1, 2],
        [1, 3],
        [1, 4],
      ],
      [0, 1, 2, 3, 4, 0],
    ],
    [
      ["Publisher", "Node A", "Node B"],
      [
        [0, 1],
        [0, 2],
      ],
      [0, 1, 2, 2, 2],
    ],
  ];
  const [names, edges, active] = graphs[topic];
  const xy = names.map((_, i) => [
    50 + 35 * Math.cos(-Math.PI + (2 * Math.PI * i) / names.length),
    39 + 29 * Math.sin(-Math.PI + (2 * Math.PI * i) / names.length),
  ]);
  return { names, edges, xy, active };
}
function drawTopology(svg, id, topic, value, events, current) {
  const graph = mapGraph(id, topic, value);
  const [w, h] = [Math.max(300, Math.min(700, svg.clientWidth)) - 20, 290],
    coords = graph.xy.map(([x, y]) => [w * 0.01 * x + 10, h * 0.01 * y + 38]);
  let active = graph.active[current];
  if (id === "distributed" && topic === 2 && current === 2)
    active = 2 + "ABC".indexOf(events[current][0].slice(-1));
  if (id === "distributed" && topic === 5 && events[current]?.[0] === "Answer")
    active = 0;
  const previous = graph.active[current - 1];
  const destination = value === "orders-b" ? 6 : 5;
  const route =
    id === "architecture" && topic === 0
      ? [
          [],
          [[0, 1]],
          [],
          [],
          [[1, destination]],
          [
            [destination, 1],
            [1, 0],
          ],
        ][current] || []
      : [[previous, active]];
  for (const [a, b] of graph.edges) {
    const [x, y] = coords[a],
      [xx, yy] = coords[b],
      mid = (x + xx) / 2;
    const lit = route.some(
      ([from, to]) => (a === from && b === to) || (a === to && b === from),
    );
    const policy = id === "architecture" && [3, 4].includes(a);
    svg.append(
      svgNode("path", {
        d: "M" + x + " " + y + "H" + mid + "V" + yy + "H" + xx,
        class: lit ? "edge live" : policy ? "edge config" : "edge",
      }),
    );
  }
  coords.forEach(([x, y], i) => {
    const name = graph.names[i],
      group = svgNode("g", {
        class: i === active ? "node selected" : "node",
        transform: "translate(" + x + " " + y + ")",
      });
    const server =
      /orders|Shard|Redis|Replica|Primary|Gateway|Instance|Node/.test(name);
    if (server) {
      for (const row of [-12, -3, 6]) {
        group.append(
          svgNode("rect", { x: -19, y: row, width: 38, height: 8, rx: 1 }),
          svgNode("path", {
            d: "M-15 " + (row + 4) + "h5 M7 " + (row + 4) + "h7",
            class: "glyph",
          }),
        );
      }
    } else if (name === "Client" || name === "Stub") {
      group.append(
        svgNode("rect", { x: -16, y: -13, width: 32, height: 22, rx: 2 }),
        svgNode("path", { d: "M0 9v5m-10 0h20", class: "edge live" }),
      );
    } else {
      group.append(
        svgNode("rect", {
          x: -12,
          y: -12,
          width: 24,
          height: 24,
          rx: 2,
          transform: "rotate(45)",
        }),
        svgNode("path", { d: "M-7 -3h14 M-7 2h10 M-7 7h6", class: "glyph" }),
      );
    }
    group.append(
      svgNode("text", { x: 0, y: 32, "text-anchor": "middle" }, name),
    );
    svg.append(group);
  });
}
function redisExchange(svg, value, current, width) {
  const x = width - 58,
    mid = width / 2;
  svg.setAttribute("viewBox", "0 0 " + width + " 180");
  const pair = [
    { name: "Client", x: 54 },
    { name: "Redis", x },
  ];
  pair.forEach((n, i) => {
    const g = svgNode("g", {
      class: (current === 1 ? i === 1 : current >= 0 && i === 0)
        ? "node selected"
        : "node",
    });
    g.append(
      svgNode("rect", { x: n.x - 26, y: 14, width: 52, height: 28, rx: 2 }),
      svgNode("path", {
        d: "M" + (n.x - 16) + " 24h18m-18 7h30",
        class: "glyph",
      }),
      svgNode("text", { x: n.x, y: 61, "text-anchor": "middle" }, n.name),
    );
    svg.append(
      g,
      svgNode("path", { d: "M" + n.x + " 69v90", class: "edge config" }),
    );
  });
  const ok = value !== "宕机";
  for (const [y, from, to, caption, lit] of [
    [94, 54, x, "GET cart", current >= 0],
    [145, x, 54, ok ? "value" : "connection error", current >= 1],
  ]) {
    const d = from < to ? 1 : -1;
    svg.append(
      svgNode("path", {
        d:
          "M" +
          from +
          " " +
          y +
          "H" +
          to +
          "m" +
          -d * 8 +
          " -4l" +
          d * 8 +
          " 4l" +
          -d * 8 +
          " 4",
        class: lit ? "edge live" : "edge",
      }),
      svgNode(
        "text",
        { x: mid, y: y - 8, "text-anchor": "middle", class: "packet-label" },
        caption,
      ),
    );
  }
}
function drawSequence(svg, id, events, current) {
  const n = events.length;
  const width = Math.max(300, Math.min(700, svg.clientWidth)),
    track = width < 440 ? 115 : 165;
  events.forEach(([label], i) => {
    const y = 25 + i * 31;
    const stride = (width - track - 20) / n;
    const x = track + i * stride;
    const group = svgNode("g", {
      class: i === current ? "node selected" : "node",
    });
    group.append(
      svgNode("text", { x: 14, y: y + 5 }, label),
      svgNode("path", {
        d: "M" + track + " " + y + "H" + (width - 16),
        class: "edge",
      }),
      svgNode("rect", {
        x,
        y: y - 5,
        width: Math.max(5, stride - 4),
        height: 10,
        rx: 1,
      }),
    );
    if (i && i <= current) {
      const lastX = track + (i - 1) * stride;
      group.append(
        svgNode("path", {
          d: "M" + lastX + " " + (y - 31) + "V" + y + "H" + x,
          class: "edge live",
        }),
      );
    }
    svg.append(group);
  });
}
window.drawExhibit = function (svg, id, topic, value, events, current) {
  svg.replaceChildren();
  const network = ["architecture", "distributed"].includes(id);
  const width = Math.max(300, Math.min(700, svg.clientWidth));
  svg.setAttribute(
    "viewBox",
    "0 0 " +
      width +
      " " +
      (network ? 305 : Math.max(160, events.length * 31 + 16)),
  );
  svg.setAttribute(
    "aria-label",
    network ? "节点关系与当前活动节点" : "请求阶段与当前执行位置",
  );
  if (id === "distributed" && topic === 0)
    redisExchange(svg, value, current, width);
  else if (network) drawTopology(svg, id, topic, value, events, current);
  else if (id === "ai" && topic === 3) drawStream(svg, events, current, width);
  else if (id === "playground" || id === "ai")
    drawPipeline(svg, events, current, width);
  else drawSequence(svg, id, events, current);
};
