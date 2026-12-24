// Keep the preview in sync with the round-robin experiment in Gateway Atlas.
const roundRobin = window.playgroundModels?.find(([title]) => title === "负载均衡");
const send = document.querySelector("#send-request");
const diagram = document.querySelector(".network");
const result = document.querySelector(".route-state");
const packet = document.querySelector("#outbound");
const motion = matchMedia("(prefers-reduced-motion: reduce)");

function travel(branch, finish) {
  const inlet = diagram.querySelector(".trunk");
  const split = inlet.getTotalLength();
  const length = split + branch.getTotalLength();
  const start = performance.now();

  function frame(now) {
    const progress = Math.min(1, (now - start) / 760);
    if (progress >= 1 || motion.matches) {
      packet.setAttribute("visibility", "hidden");
      finish();
      return;
    }
    const distance = length * progress;
    const point = distance < split
      ? inlet.getPointAtLength(distance)
      : branch.getPointAtLength(distance - split);
    packet.setAttribute("cx", point.x);
    packet.setAttribute("cy", point.y);
    packet.setAttribute("visibility", "visible");
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function simulate() {
  if (send.getAttribute("aria-disabled") === "true") return;
  const trace = roundRobin[3](diagram.querySelectorAll(".peer").length);
  const peer = trace.find(([step]) => step === "Peer")[1];
  const status = trace.at(-1)[0];
  for (const element of diagram.querySelectorAll("[data-peer]")) {
    element.classList.toggle("selected", element.dataset.peer === peer);
  }

  function complete() {
    result.textContent = peer + "  →  " + status;
    send.removeAttribute("aria-disabled");
  }
  if (motion.matches) return complete();
  send.setAttribute("aria-disabled", "true");
  result.textContent = "正在转发至 " + peer;
  travel(diagram.querySelector(".branch.selected"), complete);
}

if (roundRobin) {
  send.hidden = false;
  send.addEventListener("click", simulate);
}
