(() => {
  const canvas = document.querySelector(".sound-field");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Three banks of harmonics. The quietest one sits furthest from the viewer.
  const banks = [
    { strands: 14, frequency: 7.2, phase: 2.7, lift: -.14, radius: .11, light: .26 },
    { strands: 22, frequency: 5.4, phase: 1.3, lift: .11, radius: .19, light: .58 },
    { strands: 32, frequency: 6.4, phase: 0, lift: 0, radius: .24, light: 1 }
  ];
  const grains = Array.from({ length: 68 }, (_, i) => ({
    x: (i * .618034 + .12) % 1, y: (i * .414214 + .37) % 1,
    depth: (i * .732051 + .29) % 1
  }));
  const pointer = { x: .55, y: .5, strength: 0 };
  const target = { ...pointer };
  let pulse = null;
  let width, height, ink;
  let visible = false, paused = false, frame = 0, last = 0, time = 0;
  let scroll = 0, scrollTarget = 0;

  function resize() {
    const box = canvas.getBoundingClientRect();
    width = box.width;
    height = box.height;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio, 1.75);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ink = ctx.createLinearGradient(0, 0, width, 0);
    for (const [stop, color] of [[0,"#6c432000"],[.16,"#b28042"],[.39,"#f1ca82"],
      [.55,"#a46a31"],[.76,"#ffe5a6"],[1,"#b67d39"]]) ink.addColorStop(stop, color);
    if (visible) draw();
  }

  function draw() {
    if (!ink) return;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
    const steps = Math.ceil(width / 6);
    for (const bank of banks) {
      // Project an open ribbon. As it twists, adjacent traces converge and flare.
      const columns = [];
      for (let j = 0; j <= steps; j++) {
        const u = j / steps;
        const phase = u * bank.frequency + bank.phase - time * .41 + scroll * .85;
        const envelope = .48 + .52 * Math.sin(Math.PI * u);
        const distance = u - pointer.x;
        const pressure = Math.exp(-distance * distance * 21) * pointer.strength;
        const bend = pressure * ((pointer.y - .5) * .82 + .075 * Math.cos(distance * 15));
        let ripple = 0;
        if (pulse) {
          const age = time - pulse.at;
          const front = Math.abs(u - pulse.x) - age * .42;
          ripple = .09 * Math.exp(-age * 1.7 - front * front * 100) * Math.cos(front * 24);
        }
        const axis = .49 + bank.lift + .14 * Math.sin(phase) +
          .075 * Math.sin(phase * 1.8 + time * .23) + bend + ripple;
        const twist = u * 7.6 - time * .28 + bank.phase + scroll + pressure * 1.2;
        columns.push({
          x: u * width, y: axis * height,
          span: Math.sin(twist) * bank.radius * height * envelope,
          fold: Math.cos(twist) * bank.radius * height * .8 * envelope,
          skew: Math.cos(twist) * width * .038
        });
      }
      for (let i = 0; i < bank.strands; i++) {
        const v = i / (bank.strands - 1) * 2 - 1;
        const curve = 1 - v * v;
        ctx.globalAlpha = bank.light * (.39 + .48 * Math.pow(Math.abs(v), 3));
        ctx.lineWidth = i % 8 === 0 ? 1.35 : .8;
        ctx.beginPath();
        for (let j = 0; j < columns.length; j++) {
          const col = columns[j];
          const x = col.x + v * col.skew, y = col.y + v * col.span + curve * col.fold;
          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#f8d18a";
    for (const grain of grains) {
      const u = (grain.x + time * (.002 + grain.depth * .004)) % 1;
      const y = grain.y * .84 + .08 + .035 * Math.sin(time * .26 + grain.x * 11)
        + grain.depth * scroll * .055;
      ctx.globalAlpha = (.1 + .48 * grain.depth) * Math.sin(Math.PI * u);
      ctx.beginPath();
      ctx.arc(width * u, height * y, .4 + grain.depth * .75, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, .05) : 0;
    last = now;
    time += dt;
    const ease = 1 - Math.exp(-dt * 11);
    for (const key of ["x", "y", "strength"]) pointer[key] += (target[key] - pointer[key]) * ease;
    scroll += (scrollTarget - scroll) * ease;
    if (pulse && time - pulse.at > 2) pulse = null;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function updatePlayback() {
    paused = document.documentElement.classList.contains("motion-off");
    if (visible && !paused && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = last = 0;
      if (visible && !document.hidden) draw();
    }
  }
  function readScroll() {
    if (!visible) return;
    const box = canvas.getBoundingClientRect();
    scrollTarget = (innerHeight - 2 * box.top - box.height) / (innerHeight + box.height);
  }
  function aim(event) {
    if (!event.isPrimary || paused) return;
    const box = canvas.getBoundingClientRect();
    target.x = (event.clientX - box.left) / box.width;
    target.y = (event.clientY - box.top) / box.height;
    target.strength = 1;
  }
  canvas.addEventListener("pointermove", aim);
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || paused) return;
    aim(event);
    pulse = { x: target.x, at: time };
  });
  function release() { target.strength = 0; }
  canvas.addEventListener("pointerleave", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("pointerup", event => { if (event.pointerType !== "mouse") release(); });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    readScroll();
    updatePlayback();
  }).observe(canvas);
  new MutationObserver(updatePlayback).observe(document.documentElement, {
    attributes: true, attributeFilter: ["class"]
  });
  document.addEventListener("visibilitychange", updatePlayback);
  window.addEventListener("scroll", readScroll, { passive: true });
  resize();
})();
