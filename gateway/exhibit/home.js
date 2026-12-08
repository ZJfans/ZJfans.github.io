const routes = [
  [
    "GET /orders → gateway → upstream",
    "Control plane",
    "Data plane",
    "Upstream",
  ],
  ["POST /chat → router → model", "Model policy", "Model router", "Model pool"],
  [
    "tools/call → gateway → tool",
    "Tool registry",
    "Tool policy",
    "Tool server",
  ],
];
document.querySelectorAll(".tabs button").forEach(
  (button, index) =>
    (button.onclick = () => {
      document
        .querySelectorAll(".tabs button")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      const [route, ...labels] = routes[index];
      document.querySelector(".path").textContent = route;
      document
        .querySelectorAll(".legend text")
        .forEach((node, i) => (node.textContent = labels[i]));
      document
        .querySelectorAll(".mobile-key span")
        .forEach((node, i) => (node.textContent = labels[i]));
      document.querySelector(".internal").style.transform =
        "translateY(" + [0, -32, 32][index] + "px)";
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        document.querySelectorAll(".signal").forEach((line) =>
          line.animate(
            [
              { strokeDasharray: "9 7", strokeDashoffset: 64 },
              { strokeDasharray: "9 7", strokeDashoffset: 0 },
            ],
            { duration: 690 },
          ),
        );
    }),
);
