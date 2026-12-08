// Each segment describes a protocol transition. On narrow screens the path folds into rows.
window.drawPipeline = function (svg, events, current, width) {
  const cols = width < 440 ? 2 : Math.min(4, events.length);
  const dx = (width - 48) / cols,
    dy = 78;
  const pos = (i) => [
    24 +
      dx *
        (0.5 + (Math.floor(i / cols) % 2 ? cols - 1 - (i % cols) : i % cols)),
    36 + Math.floor(i / cols) * dy,
  ];
  svg.setAttribute(
    "viewBox",
    "0 0 " + width + " " + (Math.ceil(events.length / cols) * dy + 16),
  );
  events.forEach(([name], i) => {
    const [x, y] = pos(i);
    if (i) {
      const [a, b] = pos(i - 1);
      svg.append(
        svgNode("path", {
          d: "M" + a + " " + b + "L" + x + " " + y,
          class: i <= current ? "edge live" : "edge",
        }),
      );
    }
  });
  events.forEach(([name], i) => {
    const [x, y] = pos(i),
      group = svgNode("g", { class: i === current ? "node selected" : "node" });
    group.append(
      svgNode("rect", {
        x: x - 9,
        y: y - 9,
        width: 18,
        height: 18,
        transform: "rotate(45 " + x + " " + y + ")",
      }),
      svgNode("text", { x, y: y + 30, "text-anchor": "middle" }, name),
    );
    svg.append(group);
  });
};
window.drawStream = function (svg, events, current, width) {
  const laneWidth = width - 50;
  svg.setAttribute("viewBox", "0 0 " + width + " 172");
  svg.append(svgNode("path", { d: "M25 68H" + (width - 25), class: "edge" }));
  events.forEach(([name], i) => {
    const x = 25 + (laneWidth * (i + 0.5)) / events.length;
    const group = svgNode("g", {
      class: i <= current ? "node selected" : "node",
    });
    group.append(
      svgNode("rect", { x: x - 6, y: 50, width: 12, height: 36 }),
      svgNode("text", { x, y: 106, "text-anchor": "middle" }, name),
    );
    svg.append(group);
  });
  const combined = events
    .slice(0, current + 1)
    .filter(([name]) => name.startsWith("Delta"))
    .map((e) => e[1])
    .join("");
  svg.append(
    svgNode("text", { x: 25, y: 149, class: "stream-output" }, combined),
  );
};
