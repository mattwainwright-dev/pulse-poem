const stanzas = document.querySelectorAll(".stanza");
const pulseField = document.querySelector(".pulse-field");
const particleField = document.querySelector(".particles");
const codeFragments = document.querySelector(".code-fragments");
const poemAudio = document.getElementById("poem-audio");
const enterPulse = document.getElementById("enter-pulse");
const communityPaths = communityMap.flat();
const communityTargets = communityPaths.flatMap(({ points }) => points);
const communityParticles = [];
const floatingParticleCount = 100;
const collisionDuration = 2500;
const communityMoveDuration = 2100;
let communityTimer;
let communityReleaseTimer;
let communityReadyAt = 0;

function particleCenters() {
  return communityParticles.map((particle) => {
    const { left, top, width, height } = particle.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
  });
}

// Offset each particle from its new layout back to its last visible position.
function moveParticlesFrom(startCenters) {
  const endCenters = particleCenters();

  communityParticles.forEach((particle, index) => {
    const [startX, startY] = startCenters[index];
    const [endX, endY] = endCenters[index];
    particle.animate(
      { translate: [`${startX - endX}px ${startY - endY}px`, "0px 0px"] },
      {
        duration: communityMoveDuration,
        easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
        fill: "backwards",
        id: "community-move",
      },
    );
  });
}

function cancelParticleMoves() {
  communityParticles.forEach((particle) => {
    particle.getAnimations().find(({ id }) => id === "community-move")?.cancel();
  });
}

function assignCommunityTargets(centers) {
  const { left, top, width, height } = communityFrame;
  const centerX = left + width / 2;
  const centerY = top + height / 2;
  const units = `min(${90 / width}vw, ${90 / height}vh)`;
  const scale = 0.9 * Math.min(window.innerWidth / width, window.innerHeight / height);
  const available = new Set(communityParticles.keys());

  for (const [x, y] of communityTargets) {
    const offsetX = x - centerX;
    const offsetY = y - centerY;
    const targetX = window.innerWidth / 2 + offsetX * scale;
    const targetY = window.innerHeight / 2 + offsetY * scale;
    let closest;
    let closestDistance = Infinity;

    for (const index of available) {
      const [startX, startY] = centers[index];
      const distance = (startX - targetX) ** 2 + (startY - targetY) ** 2;
      if (distance < closestDistance) {
        closest = index;
        closestDistance = distance;
      }
    }

    available.delete(closest);
    communityParticles[closest].style.setProperty("--community-x", `calc(50% + ${units} * ${offsetX})`);
    communityParticles[closest].style.setProperty("--community-y", `calc(50% + ${units} * ${offsetY})`);
  }
}

function createCommunityLinks() {
  const svgNamespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNamespace, "svg");
  const { left, top, width, height } = communityFrame;
  svg.classList.add("community-links");
  svg.setAttribute("viewBox", `${left} ${top} ${width} ${height}`);

  for (const { points, depth, links = [] } of communityPaths) {
    for (const index of links) {
      const [x1, y1] = points[index];
      const [x2, y2] = points[index + 1];
      const line = document.createElementNS(svgNamespace, "line");
      line.setAttribute("x1", x1);
      line.setAttribute("y1", y1);
      line.setAttribute("x2", x2);
      line.setAttribute("y2", y2);
      line.setAttribute("stroke-opacity", 0.12 + depth * 0.15);
      line.setAttribute("vector-effect", "non-scaling-stroke");
      svg.appendChild(line);
    }
  }

  particleField.appendChild(svg);
}

function formCommunity() {
  const centers = particleCenters();
  cancelParticleMoves();
  assignCommunityTargets(centers);
  particleField.classList.remove("unified", "colliding", "releasing");
  particleField.classList.add("community");
  moveParticlesFrom(centers);
}

function scheduleCommunity() {
  if (communityTimer !== undefined || particleField.classList.contains("community")) return;

  particleField.classList.add("active");
  communityReadyAt = performance.now() + collisionDuration + communityMoveDuration;
  communityTimer = setTimeout(() => {
    communityTimer = undefined;
    formCommunity();
  }, collisionDuration);
}

function leaveCommunity(nextClass) {
  clearTimeout(communityTimer);
  clearTimeout(communityReleaseTimer);
  communityTimer = undefined;
  communityReleaseTimer = undefined;
  communityReadyAt = 0;
  const wasCommunity = particleField.classList.contains("community");
  const centers = wasCommunity ? particleCenters() : [];
  if (wasCommunity) cancelParticleMoves();
  particleField.classList.remove("community", "unified", "colliding", "releasing");
  particleField.classList.add(nextClass);
  if (wasCommunity) moveParticlesFrom(centers);
}

function releaseCommunity() {
  const { top, bottom } = stanzas[12].getBoundingClientRect();
  const timeToShowCommunity = communityReadyAt + 450 - performance.now();

  // On tall screens both stanzas can enter together. Give the visible formation time to finish.
  if (bottom > 0 && top < window.innerHeight && timeToShowCommunity > 0) {
    clearTimeout(communityReleaseTimer);
    communityReleaseTimer = setTimeout(() => leaveCommunity("releasing"), timeToShowCommunity);
  } else {
    leaveCommunity("releasing");
  }
}

let vibrationStarted = false;
let networkCreated = false;

enterPulse.addEventListener("click", async () => {
  poemAudio.volume = 1;
  poemAudio.currentTime = 0;

  try {
    await poemAudio.play();
    enterPulse.classList.add("hidden");
  } catch (error) {
    console.error("Audio failed:", error);
  }
});

function initializeParticles() {
  const particleCount = communityTargets.length + floatingParticleCount;

  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement("span");

    particle.classList.add("particle");

    particle.style.setProperty("--field-x", `${Math.random() * 100}%`);
    particle.style.setProperty("--field-y", `${Math.random() * 100}%`);

    particle.style.setProperty("--drift-x", `${Math.random() * 100 - 50}px`);

    particle.style.setProperty("--drift-y", `${Math.random() * 120 - 60}px`);

    particle.style.setProperty(
      "--collision-x",
      `${Math.random() * 320 - 160}px`,
    );

    particle.style.setProperty(
      "--collision-y",
      `${Math.random() * 240 - 120}px`,
    );

    particle.style.animationDelay = `-${Math.random() * 6}s`;
    particle.style.animationDuration = `${6 + Math.random() * 5}s`;

    if (i < communityTargets.length) {
      particle.classList.add("community-member");
      communityParticles.push(particle);
    }
    particleField.appendChild(particle);
  }

  createCommunityLinks();
}

function createNetwork() {
  if (networkCreated) {
    return;
  }

  networkCreated = true;

  const network = document.createElement("div");
  network.classList.add("pulse-network");

  const nodes = [
    { x: 14, y: 31 },
    { x: 25, y: 20 },
    { x: 37, y: 34 },
    { x: 50, y: 22 },
    { x: 63, y: 35 },
    { x: 76, y: 19 },
    { x: 87, y: 32 },

    { x: 19, y: 52 },
    { x: 33, y: 57 },
    { x: 49, y: 48 },
    { x: 66, y: 56 },
    { x: 82, y: 51 },

    { x: 13, y: 72 },
    { x: 27, y: 80 },
    { x: 42, y: 69 },
    { x: 57, y: 79 },
    { x: 72, y: 70 },
    { x: 88, y: 77 },
  ];

  const connections = [
    [0, 1],
    [0, 7],
    [1, 2],
    [1, 3],
    [2, 3],
    [2, 8],
    [2, 9],
    [3, 4],
    [3, 9],
    [4, 5],
    [4, 9],
    [4, 10],
    [5, 6],
    [5, 10],
    [6, 11],
    [7, 8],
    [7, 12],
    [8, 9],
    [8, 13],
    [8, 14],
    [9, 10],
    [9, 14],
    [9, 15],
    [10, 11],
    [10, 15],
    [10, 16],
    [11, 17],
    [12, 13],
    [13, 14],
    [14, 15],
    [15, 16],
    [16, 17],
  ];

  const svgNamespace = "http://www.w3.org/2000/svg";

  const svg = document.createElementNS(svgNamespace, "svg");
  svg.classList.add("network-lines");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");

  connections.forEach(([startIndex, endIndex], index) => {
    const start = nodes[startIndex];
    const end = nodes[endIndex];

    const line = document.createElementNS(svgNamespace, "line");

    line.setAttribute("x1", start.x);
    line.setAttribute("y1", start.y);
    line.setAttribute("x2", end.x);
    line.setAttribute("y2", end.y);

    line.style.animationDelay = `${index * 0.055}s`;

    svg.appendChild(line);
  });

  network.appendChild(svg);

  nodes.forEach((node, index) => {
    const dot = document.createElement("span");

    dot.classList.add("network-node");
    dot.style.left = `${node.x}%`;
    dot.style.top = `${node.y}%`;
    dot.style.animationDelay = `${index * 0.08}s`;

    network.appendChild(dot);
  });

  particleField.appendChild(network);
}

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting && entry.target === stanzas[12] &&
          communityReleaseTimer !== undefined) {
        leaveCommunity("releasing");
      }

      if (entry.isIntersecting) {
        entry.target.classList.add("visible");

        const stanzaIndex = [...stanzas].indexOf(entry.target);

        if (stanzaIndex >= 3) {
          pulseField.classList.add("active");
        }

        if (stanzaIndex === 5 && !vibrationStarted) {
          vibrationStarted = true;

          const vibrate = () => {
            document.body.classList.remove("vibrating");

            void document.body.offsetWidth;

            document.body.classList.add("vibrating");
          };

          vibrate();
          setInterval(vibrate, 2000);
        }

        if (stanzaIndex === 9) {
          particleField.classList.add("active");
        }

        if (stanzaIndex === 11) {
          particleField.classList.add("unified");
        }

        if (stanzaIndex === 12) {
          leaveCommunity("colliding");
          scheduleCommunity();
        }

        if (stanzaIndex === 13) {
          scheduleCommunity();
        }

        if (stanzaIndex === 14) {
          particleField.classList.add("responsive");
          codeFragments.classList.add("active");
        }

        if (stanzaIndex === 16) {
          releaseCommunity();
          pulseField.classList.add("quiet");
        }

        if (stanzaIndex === 19) {
          entry.target.classList.add("final");
        }
      }
    });
  },
  {
    threshold: 0.45,
  },
);

initializeParticles();

stanzas.forEach((stanza) => {
  observer.observe(stanza);
});

document.addEventListener("mousemove", (event) => {
  if (
    !particleField.classList.contains("community") &&
    !particleField.classList.contains("responsive")
  ) {
    return;
  }

  const x = (event.clientX / window.innerWidth - 0.5) * 32;
  const y = (event.clientY / window.innerHeight - 0.5) * 32;

  particleField.style.setProperty("--mouse-x", x);
  particleField.style.setProperty("--mouse-y", y);
});
