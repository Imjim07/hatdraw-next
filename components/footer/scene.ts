// The footer's 3D stage: cowries, beads, a gift and a mini ṣẹ̀kẹ̀rẹ̀ drop onto the wordmark when
// the footer scrolls in, bounce, settle, and can be dragged, thrown or tapped to hop. Ported from
// the 21st.dev fuzzy-critter-footer (docs/reference/), with its fur and eyes taken out, lights
// and a reflection map added for the glossy objects, and these changes:
// - Touch: a finger on an object never blocks scrolling. Nothing is prevented on touch; if the
//   browser takes the gesture for a scroll (pointercancel) the object is just let go, with no hop.
// - Sounds (after the first touch only): a "clack" for beads and cowries landing, a soft thud for
//   the gift and the gourd, and a rattle when the ṣẹ̀kẹ̀rẹ̀ is tapped (it also shakes).
// - The frame loop stops off screen and while the tab is hidden.
// Loaded with import() by components/footer/KadaraFooter.tsx when the footer is near, on the home
// page only, so three.js stays out of every other bundle.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { bendFor, bodyAt, dropStart, floorFor, makeBody, restInRow, stepBodies, unitFor, type Body, type World } from "@/lib/footerPhysics";
import { halfExtents, objectsFor, type FooterObject } from "@/lib/footerObjects";

export type SceneOptions = {
  root: HTMLElement;
  stage: HTMLElement;
  haze: HTMLElement | null;
  word: HTMLElement | null;
  /** The legal row: the stage starts below it, so objects never cover links */
  row: HTMLElement | null;
  reduced: boolean;
  /** MeshStandardMaterial instead of MeshPhysicalMaterial (devices with ≤ 4 GB) */
  lite: boolean;
  sound: boolean;
  volume?: number;
  gravity?: number;
  bounce?: number;
  idleHops?: boolean;
  /** The wordmark is arcing in: wait for it before dropping */
  curve?: boolean;
  onTap?: (id: FooterObject["id"]) => void;
};

type Rig = {
  spec: FooterObject;
  outer: THREE.Group;
  inner: THREE.Group;
  shadow: THREE.Mesh;
  /** half extents of the built object, in units */
  hw: number;
  hh: number;
  spin: number;
  spinV: number;
  sq: number;
  sqV: number;
  shake: number;
  lastThud: number;
};

/** Mounts the stage; throws if WebGL isn't available. Returns the re-drop and the cleanup. */
export function mountScene(o: SceneOptions) {
  const { root, stage, haze, word, row, reduced, lite } = o;
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  const phone = stage.clientWidth < 640 || matchMedia("(pointer: coarse)").matches;
  gl.setPixelRatio(Math.min(phone ? 1.5 : 2, devicePixelRatio || 1));
  gl.setClearColor(0x000000, 0);
  gl.domElement.className = "kdf-canvas";
  stage.appendChild(gl.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, 1, 1, 0, -2000, 2000);
  cam.position.z = 1000;
  // light the objects didn't need as fur: sky and ground, a key from the upper left, and soft
  // reflections from a room environment (made once)
  scene.add(new THREE.HemisphereLight(0xf4f1ea, 0x141a33, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(-0.6, 1, 0.8);
  scene.add(key);
  const pmrem = new THREE.PMREMGenerator(gl);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.55;

  const world: World = { w: 1, h: 1, floor: 10, gravity: o.gravity ?? 2600, bounce: o.bounce ?? 0.32 };
  let unit = 100;
  const place = () => {
    if (row) {
      const top = row.offsetTop + row.offsetHeight + 6;
      stage.style.top = top + "px";
      if (haze) {
        haze.style.top = top + "px";
        haze.style.height = Math.max(36, (word ? word.offsetTop : top + 150) - top - 4) + "px";
      }
    }
    world.w = Math.max(1, stage.clientWidth);
    world.h = Math.max(1, stage.clientHeight);
    gl.setSize(world.w, world.h, false);
    cam.right = world.w;
    cam.top = world.h;
    cam.updateProjectionMatrix();
    unit = unitFor(world.w);
    world.floor = floorFor(unit);
  };
  place();

  // the soft floor shadow, in the ink colour
  const blob = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d");
    if (x) {
      const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, "rgba(10,14,32,0.42)");
      g.addColorStop(0.5, "rgba(10,14,32,0.16)");
      g.addColorStop(1, "rgba(10,14,32,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    }
    return new THREE.CanvasTexture(c);
  })();

  // ---- the objects ----
  const specs = objectsFor(world.w);
  const bodies: Body[] = [];
  // Collision radius: the average of the object's half width and height (a cowrie is wide and
  // low); the visual is drawn lower by the difference, so it still sits on the floor.
  const radius = (r: Rig) => unit * r.spec.k * (r.hw + r.hh) / 2;
  const rigs: Rig[] = specs.map((spec) => {
    const inner = new THREE.Group();
    inner.add(spec.build(lite));
    inner.rotation.y = spec.yaw;
    const { w, h } = halfExtents(inner);
    const outer = new THREE.Group();
    outer.add(inner);
    scene.add(outer);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }));
    shadow.position.z = -900;
    shadow.visible = false;
    scene.add(shadow);
    const rig: Rig = { spec, outer, inner, shadow, hw: w, hh: h, spin: 0, spinV: 0, sq: 0, sqV: 0, shake: 0, lastThud: 0 };
    bodies.push(makeBody(radius(rig), unit * spec.k * w));
    return rig;
  });

  // ---- sound: only after a gesture ----
  let audio: AudioContext | null = null;
  const volume = Math.max(0, Math.min(1, o.volume ?? 0.4));
  const wake = () => {
    if (!o.sound || reduced) return;
    try {
      if (!audio) audio = new AudioContext();
      if (audio.state === "suspended") void audio.resume();
    } catch { audio = null; }
  };
  const ok = () => !!audio && audio.state === "running" && o.sound && !reduced;
  const blip = (from: number, to: number, dur: number, gain: number, type: OscillatorType = "sine") => {
    if (!ok() || !audio) return;
    const t = audio.currentTime, osc = audio.createOscillator(), g = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume * gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };
  /** the ṣẹ̀kẹ̀rẹ̀'s rattle: two 120 ms bursts of band-passed noise (3–5 kHz), 70 ms apart */
  const rattle = () => {
    if (!ok() || !audio) return;
    const len = Math.round(audio.sampleRate * 0.12), buf = audio.createBuffer(1, len, audio.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    for (const at of [0, 0.19]) {
      const src = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime + at;
      src.buffer = buf;
      bp.type = "bandpass";
      bp.frequency.value = 4000;
      bp.Q.value = 1.2;
      g.gain.setValueAtTime(volume * 0.9, t);
      src.connect(bp).connect(g).connect(audio.destination);
      src.start(t);
    }
  };
  const land = (r: Rig, h: number) => {
    if (r.spec.land === "clack") blip(900, 400, 0.05, 0.45 * h, "triangle");
    else blip(150 - r.spec.k * 30, 60, 0.16, 0.5 * h, "triangle");
  };

  const timers: number[] = [];
  const later = (ms: number, fn: () => void) => { timers.push(window.setTimeout(fn, ms)); };

  // ---- dropping in, and "Shake again" ----
  const leaving = bodies.map(() => 0);
  const dropIn = (i: number) => {
    leaving[i] = 0;
    dropStart(bodies[i], i, bodies.length, world, Math.random);
    const r = rigs[i];
    r.spin = (Math.random() - 0.5) * 2;
    r.spinV = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 4);
    r.sq = r.sqV = 0;
  };
  let held = -1;
  const drop = () => {
    timers.forEach(clearTimeout);
    timers.length = 0;
    if (reduced) {
      restInRow(bodies, world);
      return;
    }
    const start = performance.now();
    bodies.forEach((b, i) => {
      const at = i * 260 + Math.random() * 120;
      if (!b.live) {
        b.y = -9999;
        later(at, () => dropIn(i));
        return;
      }
      // already here: hop out through the top first, then fall back in on the same cadence
      later(i * 70, () => {
        if (held === i) letGo(false);
        b.onFloor = false;
        b.vy = 1.25 * Math.sqrt(2 * world.gravity * Math.max(0, world.h - b.y + b.r * 1.5 + 60));
        b.vx += (Math.random() - 0.5) * 120;
        b.va += (Math.random() - 0.5) * 6;
        leaving[i] = start + 520 + at;
      });
    });
  };
  let dropped = false;
  const watch = () => {
    if (dropped) return;
    const r = root.getBoundingClientRect();
    if (bendFor(r.top, r.height, innerHeight) <= 0.015 || r.bottom <= innerHeight + 2) {
      dropped = true;
      later(o.curve && !reduced ? 260 : 0, () => { drop(); kick(); });
    }
  };
  addEventListener("scroll", watch, { passive: true });
  addEventListener("resize", watch);

  // ---- pointer: brushing, grab, throw, tap to hop ----
  let hx = -1e4, hy = -1e4, hvx = 0, hvy = 0, lastMove = 0, grabAt = { x: 0, y: 0 }, moved = false;
  const local = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: r.bottom - e.clientY };
  };
  const track = (e: PointerEvent) => {
    const p = local(e), now = performance.now(), dt = Math.max(8, now - lastMove) / 1000;
    hvx = (p.x - hx) / dt;
    hvy = (p.y - hy) / dt;
    hx = p.x;
    hy = p.y;
    lastMove = now;
    if (Math.abs(hvx) > 4000 || Math.abs(hvy) > 4000) hvx = hvy = 0;
    if (held < 0) root.classList.toggle("kdf-over", bodyAt(bodies, p.x, p.y) >= 0);
  };
  const leave = () => {
    hx = hy = -1e4;
    root.classList.remove("kdf-over");
  };
  const dragMove = (e: PointerEvent) => {
    track(e);
    if (Math.hypot(hx - grabAt.x, hy - grabAt.y) > 6) moved = true;
  };
  /** tap: true for a pointerup that didn't move (hop); false when cancelled (a scroll) or moved */
  const letGo = (tap: boolean) => {
    removeEventListener("pointermove", dragMove);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", cancel);
    root.classList.remove("kdf-grab");
    const i = held;
    held = -1;
    if (i < 0) return;
    const b = bodies[i];
    b.held = false;
    if (tap) {
      b.vy = 950 + Math.random() * 250;
      b.vx += (Math.random() - 0.5) * 300;
      b.va += (Math.random() - 0.5) * 9;
      b.onFloor = false;
      blip(220, 520, 0.12, 0.35);
      later(90, () => blip(520, 240, 0.18, 0.25));
      if (rigs[i].spec.id === "shekere") { rigs[i].shake = 1; rattle(); }
      o.onTap?.(rigs[i].spec.id);
    } else {
      const v = Math.hypot(b.vx, b.vy), cap = 2600;
      if (v > cap) { b.vx *= cap / v; b.vy *= cap / v; }
    }
  };
  const up = () => letGo(!moved);
  const cancel = () => letGo(false);
  const grab = (e: PointerEvent) => {
    if (reduced || (e.target as Element).closest("a,button,input")) return;
    const p = local(e), i = bodyAt(bodies, p.x, p.y);
    if (i < 0) return;
    // a mouse drag mustn't select text; a finger keeps the page's scrolling
    if (e.pointerType === "mouse") e.preventDefault();
    wake();
    blip(520, 980, 0.07, 0.35);
    held = i;
    bodies[i].held = true;
    grabAt = p;
    moved = false;
    hx = p.x;
    hy = p.y;
    root.classList.add("kdf-grab");
    addEventListener("pointermove", dragMove);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
  };
  root.addEventListener("pointermove", track);
  root.addEventListener("pointerleave", leave);
  root.addEventListener("pointerdown", grab);

  const sizeBodies = () => {
    bodies.forEach((b, i) => {
      b.r = radius(rigs[i]);
      b.wall = unit * rigs[i].spec.k * rigs[i].hw;
      b.x = Math.min(world.w - b.wall, Math.max(b.wall, b.x));
      if (b.live && b.y - b.r < world.floor) b.y = world.floor + b.r;
    });
  };
  const ro = new ResizeObserver(() => {
    place();
    sizeBodies();
    if (reduced && dropped) restInRow(bodies, world);
    kick();
  });
  ro.observe(stage);
  ro.observe(root);

  // ---- frame loop: off screen or in a hidden tab, it stops ----
  let onScreen = false, raf = 0, last = performance.now(), time = 0, nextHop = 4;
  const frame = (now: number) => {
    raf = 0;
    if (!onScreen || document.hidden) return;
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    time += dt;
    if (!reduced) {
      const hand = held >= 0 ? { x: hx, y: hy } : null;
      for (let s = 0; s < 3; s++) {
        stepBodies(bodies, world, dt / 3, hand).forEach((h, i) => {
          if (h <= 0) return;
          const r = rigs[i];
          r.sqV -= h * 9;
          const t = performance.now();
          if (h >= 0.12 && t - r.lastThud > 140) { r.lastThud = t; land(r, h); }
        });
      }
      leaving.forEach((at, i) => {
        const b = bodies[i];
        if (at <= 0 || !b.live) return;
        if (b.y - b.r * 1.5 > world.h || now > at + 400) {
          b.live = false;
          b.y = -9999;
          b.vx = b.vy = 0;
          leaving[i] = -1;
          later(Math.max(0, at - now), () => dropIn(i));
        }
      });
    }
    const aware = hx > -1000;
    bodies.forEach((b, i) => {
      const r = rigs[i];
      r.shadow.visible = b.live;
      r.outer.visible = b.live;
      if (!b.live) return;
      if (!reduced) {
        // brushing past nudges a resting object
        if (held < 0 && aware && Math.hypot(b.x - hx, b.y - hy) < b.r * 1.05) {
          b.vx += hvx * 0.06;
          if (hvy > 0) b.vy += hvy * 0.05;
          b.va -= hvx * 0.0006;
        }
        // a turn about its own axis while falling, settling back on the floor
        if (b.onFloor || b.y - b.r < world.floor + 3) r.spinV += (-r.spin * 60 - r.spinV * 9) * dt;
        else r.spinV *= 1 - 0.3 * dt;
        r.spin += r.spinV * dt;
        // stretch while falling, squash on landing
        const target = b.onFloor ? 0 : Math.min(0.14, Math.abs(b.vy) / 6000);
        r.sqV += ((target - r.sq) * 220 - r.sqV * 11) * dt;
        r.sq += r.sqV * dt;
        if (r.shake > 0) r.shake = Math.max(0, r.shake - dt / 0.55);
      }
      r.inner.rotation.y = r.spec.yaw + r.spin;
      r.inner.rotation.z = r.shake > 0 ? Math.sin(time * 46) * 0.32 * r.shake : 0;
      const s = unit * r.spec.k, sy = 1 + r.sq, sx = 1 - r.sq * 0.55;
      // drawn so its own bottom (not the collision disc's) meets the floor
      const sink = b.r - s * r.hh;
      r.outer.position.set(b.x, b.y - sink - (1 - sy) * s * r.hh, 0);
      r.outer.rotation.z = b.a;
      r.outer.scale.set(s * sx, s * sy, s);
      const lift = Math.max(0, b.y - b.r - world.floor);
      r.shadow.position.set(b.x, world.floor - 1, -900);
      r.shadow.scale.set(s * r.hw * 2.3 * (1 - Math.min(0.55, lift / 500)), s * r.hh * 0.5 + 6, 1);
      (r.shadow.material as THREE.MeshBasicMaterial).opacity = 0.9 - Math.min(0.75, lift / 420);
    });
    hvx *= 0.6;
    hvy *= 0.6;
    if (o.idleHops !== false && !reduced && time > nextHop) {
      nextHop = time + 3.5 + Math.random() * 3;
      const resting = bodies.filter((b) => b.live && b.onFloor && !b.held);
      const b = resting[Math.floor(Math.random() * resting.length)];
      if (b) { b.vy = 650 + Math.random() * 300; b.va += (Math.random() - 0.5) * 5; }
    }
    gl.render(scene, cam);
    // reduced motion: nothing moves, so one frame per change is enough
    if (!reduced) raf = requestAnimationFrame(frame);
  };
  const kick = () => {
    if (onScreen && !document.hidden && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const io = new IntersectionObserver(([en]) => {
    onScreen = en.isIntersecting;
    if (onScreen) watch();
    kick();
  }, { threshold: [0, 0.2, 0.4] });
  io.observe(root);
  const onVisibility = () => kick();
  document.addEventListener("visibilitychange", onVisibility);

  return {
    drop: () => { drop(); kick(); },
    destroy: () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("scroll", watch);
      removeEventListener("resize", watch);
      root.removeEventListener("pointermove", track);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("pointerdown", grab);
      removeEventListener("pointermove", dragMove);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      root.classList.remove("kdf-over", "kdf-grab");
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        const mt = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mt)) mt.forEach((x) => x.dispose());
        else mt?.dispose();
      });
      env.dispose();
      pmrem.dispose();
      blob.dispose();
      gl.dispose();
      gl.forceContextLoss();
      gl.domElement.remove();
      if (audio) void audio.close();
    },
  };
}
