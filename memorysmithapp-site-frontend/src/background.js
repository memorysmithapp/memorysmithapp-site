/* 3D background: the brand symbol in particles, over a faint dust for depth.
   Section by section it comes apart and forms again, driven by the scroll:
   whole beside a section's title, broken into a grain across the whole
   screen while you read on, and whole again at the next section. The
   pointer parts the particles; they fall back behind it.
   Brand colors in the book's proportion: blue leads, orange signals, green connects. */
(function () {
  var canvas = document.getElementById('bg');
  if (!window.THREE || !canvas) return;
  var renderer;
  /* A phone draws at the screen's real density, up to 3x; no screen gets
     MSAA, which is expensive full-screen and invisible on soft dots. */
  var phoneGPU = window.innerWidth < 720;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phoneGPU ? 3 : 2));
  renderer.setClearColor(0x000000, 0);

  var motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduce = !!(motion && motion.matches);
  var rand = (function (s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })(11);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(50, 1, 0.1, 300);
  camera.position.set(0, 0, 24);

  function softDot() {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    var t = new THREE.Texture(c); t.needsUpdate = true; return t;
  }

  /* ---------- dust far behind, for depth ---------- */
  var D = 400, dp = new Float32Array(D * 3);
  for (var d = 0; d < D; d++) dp.set([(rand() - 0.5) * 90, (rand() - 0.5) * 50, -10 - rand() * 30], d * 3);
  var dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  var dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.09, map: softDot(), color: 0x4c8dff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  /* ---------- the symbol ----------
     Everything is placed in the shader, in world space: the symbol's own
     shape (moved, scaled and turned by uniforms) and its scattered place,
     a box as wide as the screen, so the grain spreads evenly from edge to
     edge instead of gathering on one side. */
  var mat = new THREE.ShaderMaterial({
    // On a phone the particles are small and dense: added light piled up into
    // glare, so there they cover one another instead, at full color, crisp.
    transparent: true, depthWrite: false, blending: phoneGPU ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 }, uDisperse: { value: 0 }, uPix: { value: renderer.getPixelRatio() }, uSize: { value: 1 },
      uAlpha: { value: 1 }, uSoft: { value: 0.2 }, uMouse: { value: new THREE.Vector2(99, 99) }, uPush: { value: 0 },
      uOffset: { value: new THREE.Vector3() }, uScale: { value: 1 }, uRot: { value: new THREE.Vector2() },
      uSpread: { value: new THREE.Vector3(20, 12, 7) }, uSway: { value: new THREE.Vector2() },
      uRects: { value: (function () { var a = []; for (var i = 0; i < 12; i++) a.push(new THREE.Vector4(0, 0, 0, 0)); return a; })() },
      uRectN: { value: 0 }, uFeather: { value: 40 }
    },
    vertexShader: [
      'attribute vec3 scatter, color; attribute float seed;',
      'uniform float uTime, uDisperse, uPix, uSize, uPush, uScale; uniform vec2 uMouse, uRot, uSway; uniform vec3 uOffset, uSpread;',
      'varying vec3 vC; varying float vA; varying float vD;',
      'void main(){',
      '  float t = uTime * (0.5 + seed * 0.6) + seed * 6.2831;',
      // Each particle leaves at its own moment, so the symbol frays first.
      '  float d = clamp(uDisperse * 1.35 - seed * 0.35, 0.0, 1.0); d = d * d * (3.0 - 2.0 * d);',
      '  vec3 l = position * uScale;',
      '  float cy = cos(uRot.y), sy = sin(uRot.y), cx = cos(uRot.x), sx = sin(uRot.x);',
      '  l = vec3(l.x * cy + l.z * sy, l.y, -l.x * sy + l.z * cy);',
      '  l = vec3(l.x, l.y * cx - l.z * sx, l.y * sx + l.z * cx);',
      '  vec3 home = l + uOffset;',
      '  vec3 away = scatter * uSpread + vec3(sin(t * 0.7), cos(t * 0.9), sin(t * 0.5)) * 0.35;',
      // The grain drifts with the pointer: near grains travel further than
      // far ones, so the cloud moves in depth, as one volume.
      '  away.xy += uSway * (0.55 + 0.45 * scatter.z);',
      '  vec3 p = mix(home, away, d) + vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.006;',
      '  vec4 mv = viewMatrix * vec4(p, 1.0);',
      // The pointer parts the particles: pushed aside and toward the viewer.
      '  vec2 q = mv.xy - uMouse; float r = length(q);',
      '  float f = uPush * exp(-r * r / 2.4) * (0.6 + seed * 0.8);',
      '  mv.xy += q / max(r, 0.001) * f * 1.1; mv.z += f * 3.0;',
      '  gl_PointSize = uSize * uPix * (2.0 + seed * 1.6) * (24.0 / -mv.z);',
      '  gl_Position = projectionMatrix * mv; vC = color + f * 0.25;',
      // Scattered, the grain is quieter, so text over it stays easy to read.
      '  vA = (0.7 + seed * 0.3 + f * 0.4) * (1.0 - 0.5 * d); vD = d;',
      '}'].join('\n'),
    fragmentShader: [
      'uniform float uAlpha, uSoft, uFeather; uniform vec4 uRects[12]; uniform int uRectN; varying vec3 vC; varying float vA; varying float vD;',
      'void main(){',
      '  float a = smoothstep(0.5, 0.5 - uSoft, length(gl_PointCoord - 0.5));',
      // Over the page's text the scattered grain all but fades out, with a soft edge,
      // so letters sit on a calm patch while the rest of the page keeps its sparkle.
      '  float inside = 0.0;',
      '  for (int i = 0; i < 12; i++) { if (i >= uRectN) break; vec4 r = uRects[i];',
      '    vec2 o = max(r.xy - gl_FragCoord.xy, gl_FragCoord.xy - r.zw);',
      // Rounded distance to the box, so the calm patch has no corners, and a
      // wide feather that starts inside the text, so it never reads as a shape.
      '    float dist = length(max(o, 0.0)) + min(max(o.x, o.y), 0.0);',
      '    float k = 1.0 - smoothstep(-uFeather * 0.35, uFeather, dist); inside = max(inside, k * k * (3.0 - 2.0 * k)); }',
      '  float quiet = mix(1.0, 0.22, inside * vD);',
      '  gl_FragColor = vec4(vC, a * vA * uAlpha * quiet); }'].join('\n')
  });

  var logoReady = false, logoH = 1.44;
  function buildLogo() {
    var img = new Image();
    img.onload = function () {
      var LW = 420, LH = Math.round(LW * img.height / img.width);
      var c = document.createElement('canvas'); c.width = LW; c.height = LH;
      var g = c.getContext('2d'); g.drawImage(img, 0, 0, LW, LH);
      // Sampled fine: more, smaller particles draw a sharp shape, with its
      // thin links whole, where fewer, bigger ones left holes and blots.
      var data = g.getImageData(0, 0, LW, LH).data, step = 2;
      var P = [], C = [], S = [], E = [];
      for (var y = 0; y < LH; y += step) for (var x = 0; x < LW; x += step) {
        var jx = Math.min(LW - 1, x + Math.floor(rand() * step)), jy = Math.min(LH - 1, y + Math.floor(rand() * step));
        var o = (jy * LW + jx) * 4;
        if (data[o + 3] < 140) continue;
        P.push((jx / LW - 0.5) * 2, -(jy / LH - 0.5) * 2 * (LH / LW), (rand() - 0.5) * 0.08);
        C.push(data[o] / 255, data[o + 1] / 255, data[o + 2] / 255);
        // Its scattered place: anywhere in a unit box, evenly.
        S.push(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
        E.push(rand());
      }
      logoH = (LH / LW) * 2;
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      geo.setAttribute('scatter', new THREE.Float32BufferAttribute(S, 3));
      geo.setAttribute('seed', new THREE.Float32BufferAttribute(E, 1));
      var pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
      scene.add(pts);
      fit(); measure(); place(true);
      renderer.compile(scene, camera);
      logoReady = true; last = performance.now();
      if (reduce) frame(last); else loop();
    };
    img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjcyIiB2aWV3Qm94PSIwIDAgMTAwIDcyIiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgo8ZyBpZD0iMDMgJiMyMjY7JiMxMjg7JiMxNDg7IFZhcmlhJiMxOTU7JiMxNjc7JiMxOTU7JiMxODE7ZXMgZG8gcyYjMTk1OyYjMTczO21ib2xvIj4KPGcgaWQ9IlRpbGUgJiMxOTQ7JiMxODM7IENvciBlc2N1cm8iPgo8ZyBpZD0iUyYjMTk1OyYjMTczO21ib2xvIC8gQ29yIGVzY3VybyI+CjxnIGlkPSJDJiMxOTU7JiMxNjk7cmVicm8iPgo8ZyBpZD0iR3JvdXAiPgo8cGF0aCBpZD0iVmVjdG9yIiBkPSJNNDkuOTU1MiAyOC4wNDdDNTAuMDA2MiAyNi42MjM4IDUwLjA3MTMgMjYuNDM1OCA1MC4zMzE1IDI1LjExODlDNTAuNjM1NyAyMy41NzMxIDUyLjQ2OTcgMjAuODE2OSA1Mi4wMTYxIDE5LjY1MTFDNTAuODg3MiAxOC43IDQ4LjU1MDYgMTguODY2MiA0Ny4wNjcgMTguNTQxOUMzOS4wOTk0IDE2LjgwMDcgNDAuMiA1LjExMjQyIDQ4LjE1ODMgNC41MjU1OEM1MS42MDI5IDQuMjQwNDcgNTMuOTE4OCA2LjM3ODgyIDU1LjgyNjYgOC45MzA4MkM1Ny4wNTIzIDEwLjU2OTcgNTkuMDQ5OSA5LjI0Nzc3IDU5LjkzNDMgOC4wMjgxQzYyLjg2NTYgMy45ODk0NiA2OS4yODU3IDQuODUwODUgNjkuODc0OCAxMC4yMjVDNzAuMDI0MiAxMS42NzQ0IDY5LjU3OTMgMTMuMTIyMiA2OC42NDU2IDE0LjI0MDNDNjcuNzMxMiAxNS4zMzcgNjYuNDE1OSAxNi4wMjM4IDY0Ljk5MzMgMTYuMTQ4M0M2MC41NzI3IDE2LjU0NTEgNTkuNzg2NiAxMi4wNTM5IDU3LjU4NSAxMS43MjMxQzU3LjA2MSAxMS44MTQgNTYuNTcyMiAxMi4wNjM5IDU2LjMyOTUgMTIuNTMwNEM1NS41Mjk1IDE0LjA2OTcgNTMuNzc5OCAxNi45OTYxIDUzLjY0MDkgMTguNjEwMkM1My45ODIxIDE5LjU1NiA1NS4yNDYzIDE5LjI4MjEgNTYuMTYwNyAxOS4yOTJDNTguMTY1NCAxOS4zMTM0IDYwLjA3NjggMTkuMzk4MSA2MS44Mjk5IDIwLjUxMDRDNjQuMzU1IDIxLjc1MDcgNjYuMjEwMSAyNi4yODMyIDY0Ljk3OTMgMjguOTAxNkM2MS44MDM1IDM1LjY1NzEgNjEuNDQ0OCA0MC40MzY0IDY0LjY1NCA0Ny4zMjE3QzY3LjIwMzcgNTIuNzkzOCA3Mi45OTc3IDUzLjI0MjcgNzMuNzg1NCA1OS4yNDYxQzczLjg4OTMgNjAuMDM1MyA3My43MzggNjEuMDMzOCA3My41MDk0IDYxLjc3NDdDNzIuODgxNyA2My44MzQzIDcxLjQ2MDkgNjUuNTU5NyA2OS41NiA2Ni41NzA5QzY3LjcyMDYgNjcuNTQ3MSA2NS41NTc4IDY3LjcxODQgNjMuNTg2NiA2Ny4wNDQxQzU3LjEyMDggNjQuODk4IDYwLjM1NDYgNTguMzk4NiA1NC40NDggNTUuODY1M0M0OS40Mjc2IDUzLjcxMjggNDQuMjczIDYwLjE1NTkgNDEuMjkzOSA1My45MjgzQzQwLjc1MDkgNTIuODAxOCA0MC42OTE4IDUxLjUwMjUgNDEuMTMwNiA1MC4zMzE2QzQyLjA2ODUgNDcuODA3IDQ0LjgzODUgNDYuNDMwNSA0Ny4zOTc4IDQ3LjM3MTlDNDkuNTA1MSA0OC4xNzE0IDUwLjI3NyA1MC40MzU4IDUxLjU5NDEgNTIuMDMzOUM1My42MDkyIDU0LjQ3NzMgNTYuNzQ4MSA1Ni4wMDI2IDU5Ljg1NTIgNTQuNzIzMUM2MS4yNjAxIDU0LjI1NjggNjEuODU5OCA1Mi40ODI1IDYyLjAzNzQgNTEuMDg2OUM2Mi41Mzg1IDQ3LjEyMjggNjIuMDM5MiA0Mi45OTkxIDYwLjUzOTIgMzkuMjg0M0M1OS4yNjYyIDM2LjEzNDQgNTcuMjYxNSAzNC43MjA4IDU0LjA1NDEgMzMuOTYzNEM1MS4zMzkxIDMyLjAwOCA1MC45MzI5IDMxLjA5MzkgNDkuOTU1MiAyOC4wNDdaIiBmaWxsPSIjNEM4REZGIi8+CjxwYXRoIGlkPSJWZWN0b3JfMiIgZD0iTTgyLjIzNDcgMTUuNDkzMUM4NC42NDkxIDE1LjM5ODUgODcuMDA1MyAxNi41MjA5IDg3LjgxNDIgMTguOTU0OEM4OC43MTk0IDIxLjY4MDUgODcuMTU4MyAyMy4zODYzIDg1LjkxODYgMjUuNjQ3NUM4NC43NTggMjcuMzU3NyA4NS44ODM0IDMwLjY2OTcgODcuNzIxIDMxLjYxNTVDOTIuMzk4MSAzNC4wMjI4IDk1LjY5NDEgMzYuNTM2OCA5My4xODU5IDQyLjMxOEM5Mi40NTEzIDQ0LjAxMjQgOTAuNzM2OCA0NC45NzY1IDg4Ljg5MDggNDUuNTYwN0M4Ny4xODk5IDQ1LjgxNDQgODUuNzA3NiA0NS42Mzg1IDg0LjE4NjUgNDQuNzg5OUM4Mi42ODQ4IDQzLjk2IDgxLjU3ODggNDIuNTY0NyA4MS4xMTI4IDQwLjkxNDdDODAuMDgyNCAzNy4yNTE1IDgyLjAyOSAzNS4zNjkyIDgzLjg3MTggMzIuNjY3NkM4NC40MDQ2IDMxLjg4NjUgODQuNTYxMSAzMC42MDggODQuNDcxNCAyOS42NTQzQzg0LjA0MjMgMjUuMTYzNSA3OS4xNjYyIDI1LjgxNCA3OC4wNjIgMjEuOTQ1NEM3Ny43MDY3IDIwLjcwMjUgNzcuOTI2NSAxOS4xMzM2IDc4LjU5ODMgMTguMDQxN0M3OS41ODY1IDE2LjQzOCA4MC41MDQ0IDE1LjkzNzUgODIuMjM0NyAxNS40OTMxWiIgZmlsbD0iIzRDOERGRiIvPgo8cGF0aCBpZD0iVmVjdG9yXzMiIGQ9Ik02OC45OTkgMzIuODkyOEM3MC4wMTg5IDMyLjc5NTQgNzAuOTQzOCAzMi44MjQ4IDcxLjkzNTYgMzMuMTA3NkM3Ny40MzYgMzQuNjc3MyA3My41NDgxIDQwLjI5MjEgNzQuNTgwMyA0MS45MjJDNzUuMzY2MyA0My4xNjQxIDc3LjcxNzQgNDIuOTg1NCA3OS4wMTY4IDQzLjM0OTZDODAuMDM4NSA0My42MzY1IDgwLjk5ODYgNDQuMTg5NCA4MS40OTYyIDQ1LjE2ODJDODIuMDA5NyA0Ni4xNzkyIDgyLjEzMjggNDcuNzgyNCA4MS43ODEgNDguODU3QzgxLjMyOTIgNTAuMjMzMyA4MC4yMTYxIDUwLjk3MzQgNzguOTc0NiA1MS41Njk4QzczLjUyNTIgNTIuNzc5MSA3My4yODQzIDQ4LjM1NDMgNzMuMzMxOCA0NC42MTQxQzczLjM0NTkgNDMuNTg2MyA3Mi4yOTQ0IDQyLjc4NDEgNzEuMzA5NiA0Mi42NzU4QzY2Ljg4NTQgNDIuMTg5MiA2NC4xOTUgNDAuMTY3NiA2NS45MzI0IDM1LjQxODZDNjYuNDQwNSAzNC4wMjk4IDY3LjczMTIgMzMuMzc0OSA2OC45OTkgMzIuODkyOFoiIGZpbGw9IiM0QzhERkYiLz4KPHBhdGggaWQ9IlZlY3Rvcl80IiBkPSJNNzEuMDg2MSAxOS4wODI5QzczLjg0MzMgMTguNjQ2NyA3Ni40MzM1IDIwLjUxODEgNzYuODgzNyAyMy4yNzFDNzcuMzM1NiAyNi4wMjM4IDc1LjQ3NyAyOC42MjM1IDcyLjcyNSAyOS4wODlDNjkuOTUzNyAyOS41NTc5IDY3LjMzMDEgMjcuNjgzIDY2Ljg3NDcgMjQuOTA5NUM2Ni40MjEgMjIuMTM2MSA2OC4zMDk1IDE5LjUyMjQgNzEuMDg2MSAxOS4wODI5WiIgZmlsbD0iIzM0Qzk3QSIvPgo8cGF0aCBpZD0iVmVjdG9yXzUiIGQ9Ik03NC42MzQ3IDkuNzc2OUM3Ni4yMTczIDkuNDIxNDUgNzcuNzk2NCAxMC4zOTY5IDc4LjE4NSAxMS45NzI0Qzc4LjU3MzYgMTMuNTQ4IDc3LjYzMjggMTUuMTQ1NCA3Ni4wNjQzIDE1LjU2OEM3NS4wMjE2IDE1Ljg0OTIgNzMuOTA2NyAxNS41NDQyIDczLjE1MDYgMTQuNzcwMkM3Mi4zOTYyIDEzLjk5NjQgNzIuMTIwMSAxMi44NzQ4IDcyLjQyNzggMTEuODM4N0M3Mi43MzU2IDEwLjgwMjQgNzMuNTc5NiAxMC4wMTM2IDc0LjYzNDcgOS43NzY5WiIgZmlsbD0iIzM0Qzk3QSIvPgo8cGF0aCBpZD0iVmVjdG9yXzYiIGQ9Ik03OC41MDUgMjguMzYwMkM4MC4xMTQgMjguMDczNSA4MS42NTI2IDI5LjEzODYgODEuOTQ5OCAzMC43NDQ4QzgyLjI0NyAzMi4zNTEgODEuMTkxOSAzMy44OTU5IDc5LjU4NjUgMzQuMjAzMkM3Ny45NjY5IDM0LjUxMzUgNzYuNDA1NCAzMy40NDY1IDc2LjEwNDggMzEuODI1NkM3NS44MDQxIDMwLjIwNDggNzYuODgxOSAyOC42NDk3IDc4LjUwNSAyOC4zNjAyWiIgZmlsbD0iIzM0Qzk3QSIvPgo8cGF0aCBpZD0iVmVjdG9yXzciIGQ9Ik01NC4wNTQxIDMzLjk2MzRDNDkuMjEzNiAzMy43OTI1IDQyLjg0NDQgMzYuNTg3IDM5Ljc3MTIgNDAuMjM0NkMzNi44OTQ1IDQzLjY0ODggMzguODgxMyA0Ny40MDUgMzQuMTEwNyA1MC4wNzg0QzMyLjM0ODUgNTEuMDYzMiAzMC4yNjQ0IDUxLjI5ODggMjguMzI2OSA1MC43MzI0QzIzLjEwMDQgNDkuMjAxMyAyMS4zNDk1IDQzLjAyODEgMjQuMzU4MSAzOC43NjlDMjUuMDE4NSAzNy44MzM4IDI2LjM4MjIgMzYuMjM0NCAyNi42MTAxIDM1LjE3ODFDMjcuOTI0MSAyOS4wODg1IDIwLjA2OTQgMzAuNDEyNyAxNy41NzYgMjUuNDk1QzE2LjYxOTQgMjMuNjIxOSAxNi40NTk5IDIxLjQ0MjMgMTcuMTMzNyAxOS40NUMyMC41NTM3IDkuNDA2MzIgMzYuMzQyOCAxNS42Mjk1IDMwLjk4MyAyNS41Nzc2QzMwLjAyNzYgMjcuNDEyIDI3LjExMyAzMC41MjUyIDI4LjUxNDUgMzIuNjg5N0MzMy41NzQzIDQwLjUwNDUgNDcuNDQzOCAzNS44NDIgNDkuOTU1MiAyOC4wNDdDNTAuOTMyOCAzMS4wOTM5IDUxLjMzOTEgMzIuMDA4IDU0LjA1NDEgMzMuOTYzNFoiIGZpbGw9IiNGRjlBNDUiLz4KPHBhdGggaWQ9IlZlY3Rvcl84IiBkPSJNMzguOTMwMiAyMS4xNTA2QzQyLjE0MTMgMjAuNjI3MSA0NS4xNzIzIDIyLjc5NSA0NS43MTM0IDI2LjAwMjNDNDYuMjU0NSAyOS4yMDk2IDQ0LjEwMjUgMzIuMjUxNSA0MC44OTczIDMyLjgwOThDMzcuNjY3MSAzMy4zNzI1IDM0LjU5NTkgMzEuMjAwOCAzNC4wNTA2IDI3Ljk2ODdDMzMuNTA1MyAyNC43MzY2IDM1LjY5NDQgMjEuNjc4IDM4LjkzMDIgMjEuMTUwNloiIGZpbGw9IiNGRjlBNDUiLz4KPHBhdGggaWQ9IlZlY3Rvcl85IiBkPSJNNTEuODYzMSAzNi4xNDExQzU0LjQxNDYgMzUuNzE4NSA1Ni44MjU0IDM3LjQ0NTQgNTcuMjQ0IDM5Ljk5NjhDNTcuNjY0MiA0Mi41NDggNTUuOTMzOSA0NC45NTU3IDUzLjM4MjQgNDUuMzcyM0M1MC44MzI2IDQ1Ljc4ODIgNDguNDI5OCA0NC4wNjE5IDQ4LjAxMDcgNDEuNTE0OEM0Ny41OTE3IDM4Ljk2NzggNDkuMzE1NyAzNi41NjMgNTEuODYzMSAzNi4xNDExWiIgZmlsbD0iI0ZGOUE0NSIvPgo8cGF0aCBpZD0iVmVjdG9yXzEwIiBkPSJNMTcuNDA3IDMxLjIxNDdDMTguODE4NCAzMC44NDkyIDIwLjMxNzMgMzEuMjc0OCAyMS4zMjU2IDMyLjMyNzhDMjIuMzMzOCAzMy4zODA2IDIyLjY5NCAzNC44OTYxIDIyLjI2NyAzNi4yODk4QzIxLjg0MDMgMzcuNjgzNSAyMC42OTMxIDM4LjczNzcgMTkuMjY4IDM5LjA0NTlDMTcuMTI1NSAzOS41MDg5IDE1LjAwNjEgMzguMTczOCAxNC40OTk1IDM2LjA0MThDMTMuOTkyOSAzMy45MDk3IDE1LjI4NTIgMzEuNzY0NCAxNy40MDcgMzEuMjE0N1oiIGZpbGw9IiNGRjlBNDUiLz4KPHBhdGggaWQ9IlZlY3Rvcl8xMSIgZD0iTTkuMjc0MzYgMjQuNzAxN0MxMC42OTYxIDI0LjQzNTMgMTIuMTUxMiAyNC45NTQyIDEzLjA4MzEgMjYuMDYwMUMxNC4wMTUxIDI3LjE2NTkgMTQuMjc5NyAyOC42ODc1IDEzLjc3NTkgMzAuMDQzQzEzLjI3MiAzMS4zOTg0IDEyLjA3NzUgMzIuMzc3OSAxMC42NDkzIDMyLjYwNjhDOC40ODExMyAzMi45NTQzIDYuNDM2MDggMzEuNDk1NCA2LjA1OTk1IDI5LjMzMjZDNS42ODM4MiAyNy4xNjk3IDcuMTE2MDcgMjUuMTA2MyA5LjI3NDM2IDI0LjcwMTdaIiBmaWxsPSIjRkY5QTQ1Ii8+CjxwYXRoIGlkPSJWZWN0b3JfMTIiIGQ9Ik0xMi43OTY1IDQzLjY2NjFDMTQuOTM5NSA0My4xNDgzIDE3LjA5NzMgNDQuNDYzIDE3LjYxOTQgNDYuNjA0NEMxOC4xNDE0IDQ4Ljc0NTkgMTYuODMwNyA1MC45MDU1IDE0LjY4OTYgNTEuNDMxN0MxMi41NDI2IDUxLjk1OTQgMTAuMzc1IDUwLjY0NDQgOS44NTE0OSA0OC40OTcyQzkuMzI3ODMgNDYuMzQ5NyAxMC42NDc0IDQ0LjE4NTIgMTIuNzk2NSA0My42NjYxWiIgZmlsbD0iI0ZGOUE0NSIvPgo8cGF0aCBpZD0iVmVjdG9yXzEzIiBkPSJNMzYuMDMyMiAxMi45MjAxQzM3LjY4MjMgMTIuNjcyNCAzOS4yMjU5IDEzLjc5NDkgMzkuNDk4IDE1LjQ0MDlDMzkuNzcgMTcuMDg2OCAzOC42Njk3IDE4LjY0NjIgMzcuMDI3NSAxOC45NDIzQzM1Ljk0MzQgMTkuMTM3OCAzNC44MzgzIDE4LjczNDQgMzQuMTM1MyAxNy44ODY3QzMzLjQzMjIgMTcuMDM4OSAzMy4yNDA0IDE1Ljg3ODQgMzMuNjMzMiAxNC44NDk3QzM0LjAyNjIgMTMuODIxIDM0Ljk0MjkgMTMuMDgzNSAzNi4wMzIyIDEyLjkyMDFaIiBmaWxsPSIjRkY5QTQ1Ii8+CjxwYXRoIGlkPSJWZWN0b3JfMTQiIGQ9Ik04LjYyNTYxIDM2LjI5NDdDOS41MDU4OSAzNi4wMTQ2IDEwLjQ2OSAzNi4yMjkyIDExLjE0NjkgMzYuODU2NkMxMS44MjQ5IDM3LjQ4MzkgMTIuMTEzMyAzOC40MjczIDExLjkwMTcgMzkuMzI2M0MxMS42OTA0IDQwLjIyNTQgMTEuMDExNiA0MC45NDE0IDEwLjEyNSA0MS4yMDA5QzguNzc2MzEgNDEuNTk1NyA3LjM2MDc4IDQwLjgzMjQgNi45NTAwMSAzOS40ODg2QzYuNTM5NDIgMzguMTQ0OSA3LjI4NjQgMzYuNzIxIDguNjI1NjEgMzYuMjk0N1oiIGZpbGw9IiNGRjlBNDUiLz4KPC9nPgo8L2c+CjwvZz4KPC9nPgo8L2c+Cjwvc3ZnPgo=';
  }

  /* ---------- where it forms, and how whole it is ----------
     Each section has an anchor box. The nearer an anchor is to the reading
     line, the more whole the symbol is, there; between anchors it is grain. */
  var anchors = [], tgt = { x: 0, y: 0, s: 1, d: 0 }, heroS = 1, dirty = true, visW = 1, visH = 1;
  function measure() { anchors = Array.prototype.slice.call(document.querySelectorAll('[data-icon]')); texts = Array.prototype.slice.call(document.querySelectorAll(TEXT)); dirty = true; }
  /* Text that sits straight on the grain, not inside a card. */
  var TEXT = '.eyebrow, h1, h2, .sec-sub, .hero-sub, .reveal-text, .step .num, .step h3, .step p, .facts li', texts = [];
  function quietText() {
    var vh = window.innerHeight, pr = renderer.getPixelRatio(), pad = 0, n = 0, R = mat.uniforms.uRects.value;
    for (var i = 0; i < texts.length && n < 12; i++) {
      var b = texts[i].getBoundingClientRect();
      if (b.bottom < -40 || b.top > vh + 40 || !b.width) continue;
      // Device pixels, bottom-left origin, as gl_FragCoord counts them.
      R[n++].set((b.left - pad) * pr, (vh - b.bottom - pad) * pr, (b.right + pad) * pr, (vh - b.top + pad) * pr);
    }
    mat.uniforms.uRectN.value = n; mat.uniforms.uFeather.value = 120 * pr;
  }
  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function place(snap) {
    quietText();
    if (!anchors.length) return;
    var vh = window.innerHeight, vw = window.innerWidth, line = vh * 0.42, pick = anchors[0], best = -1, near = 1e9, nearest = anchors[0];
    for (var i = 0; i < anchors.length; i++) {
      var r = anchors[i].getBoundingClientRect(), dist = Math.abs(r.top + r.height / 2 - line);
      // It comes apart over almost a full screen of scroll, not a short stretch.
      var gth = 1 - smooth(vh * 0.1, vh * 0.95, dist);
      if (gth > best) { best = gth; pick = anchors[i]; }
      if (dist < near) { near = dist; nearest = anchors[i]; }
    }
    if (best <= 0.001) pick = nearest;
    var a = pick.getBoundingClientRect();
    tgt.x = ((a.left + a.width / 2) / vw - 0.5) * visW;
    tgt.y = -((a.top + a.height / 2) / vh - 0.5) * visH;
    tgt.s = Math.min((a.width / vw) * visW / 2, (a.height / vh) * visH / logoH);
    tgt.d = 1 - Math.max(0, best);
    // The reference size is the hero's own symbol, not the closing one's.
    if (pick.closest('.hero')) heroS = tgt.s;
    // Far from any anchor, the symbol waits at the next one, unseen in the grain.
    if (snap || tgt.d > 0.97) { cur.x = tgt.x; cur.y = tgt.y; cur.s = tgt.s; }
    if (snap) cur.d = tgt.d;
    dirty = false;
  }
  var cur = { x: 0, y: 0, s: 1, d: 0 }, dVel = 0;

  var fitW = 0, fitH = 0, phone = false;
  function fit() {
    var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    if (w === fitW && h === fitH) return;
    fitW = w; fitH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z; visW = visH * camera.aspect;
    // The grain's box: the screen's width and height, with some depth.
    mat.uniforms.uSpread.value.set(visW * 0.55, visH * 0.55, 7);
    phone = w < 720;
    mat.uniforms.uSoft.value = phone ? 0.06 : 0.2;
    dirty = true;
  }
  fit();

  /* The symbol is built once the page has loaded and the browser is idle:
     sampling it and compiling the shaders would stall the first scroll. */
  function whenIdle(fn) {
    var go = function () { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 1000 }); else setTimeout(fn, 200); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  }
  whenIdle(buildLogo);

  var fitTimer = 0;
  window.addEventListener('resize', function () { clearTimeout(fitTimer); fitTimer = setTimeout(function () { fit(); measure(); }, 150); });
  if (window.ResizeObserver) new ResizeObserver(function () { dirty = true; }).observe(document.body);

  var pxN = 0, pyN = 0, lastMove = -1e9, sEase = 0, sy = 0;
  window.addEventListener('pointermove', function (ev) {
    pxN = (ev.clientX / window.innerWidth) * 2 - 1; pyN = -((ev.clientY / window.innerHeight) * 2 - 1); lastMove = performance.now();
  }, { passive: true });
  window.addEventListener('scroll', function () { dirty = true; sy = window.scrollY / window.innerHeight; if (reduce && logoReady) frame(performance.now()); }, { passive: true });

  var last = performance.now(), t0 = last, running = false;
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var t = (now - t0) / 1000;
    var k = 1 - Math.pow(0.94, dt * 60);
    if (dirty) place(false);
    // Followed with a little lag: it reads as weight, and smooths the scroll.
    var f = reduce ? 1 : Math.min(1, k * 1.5);
    cur.x += (tgt.x - cur.x) * f; cur.y += (tgt.y - cur.y) * f; cur.s += (tgt.s - cur.s) * f;
    // Coming apart and back together rides a critically damped spring: it
    // gathers momentum and settles, instead of jerking with every scroll tick.
    if (reduce) { cur.d = tgt.d; dVel = 0; }
    else { dVel += ((tgt.d - cur.d) * 14 - dVel * 7.5) * dt; cur.d = Math.min(1, Math.max(0, cur.d + dVel * dt)); }
    var u = mat.uniforms;
    u.uOffset.value.set(cur.x, cur.y, 0); u.uScale.value = cur.s; u.uDisperse.value = cur.d;
    // A slow, slight turn, and a hint of the pointer: alive, never askew.
    var hasPtr = lastMove > 0 ? 1 : 0;
    var ry = reduce ? 0 : Math.sin(t * 0.35) * 0.12 + hasPtr * pxN * 0.1, rx = reduce ? 0 : Math.sin(t * 0.27) * 0.05 - hasPtr * pyN * 0.06;
    u.uRot.value.x += (rx - u.uRot.value.x) * k; u.uRot.value.y += (ry - u.uRot.value.y) * k;
    // The particles grow with the symbol, so it is as dense at any size: the
    // big hero symbol is as full and as bright as the smaller closing one.
    var rel = Math.max(0.3, Math.min(1, cur.s / (heroS || cur.s)));
    var whole = 1 - cur.d;
    // Scattered across a wide screen the grain is brighter, so the page keeps its sparkle.
    u.uAlpha.value = (phone ? 0.95 : 1.0) * (whole + (phone ? 0.8 : 1.6) * cur.d);
    var sw = u.uSway.value, swx = reduce ? 0 : hasPtr * pxN * 1.8, swy = reduce ? 0 : hasPtr * pyN * 1.1;
    sw.x += (swx - sw.x) * k * 0.9; sw.y += (swy - sw.y) * k * 0.9;
    var grow = phone ? 1.0 : 1.3;
    u.uSize.value = (phone ? 0.6 : 0.8) * (grow * rel * whole + (phone ? 0.85 : 1.1) * cur.d);
    u.uTime.value = reduce ? 1 : t;
    var um = u.uMouse.value;
    um.x += (pxN * visW / 2 - um.x) * Math.min(1, k * 2.2); um.y += (pyN * visH / 2 - um.y) * Math.min(1, k * 2.2);
    var live = !reduce && now - lastMove < 1400 ? 1 : 0;
    u.uPush.value += (live - u.uPush.value) * k * (live ? 1.4 : 0.6);
    sEase += (sy - sEase) * k;
    dust.rotation.y = t * 0.01 + sEase * 0.06;
    dust.position.x = sw.x * 0.35; dust.position.y = sw.y * 0.35;
    renderer.render(scene, camera);
  }
  /* On a phone the background draws 30 frames per second, leaving the GPU
     free for the page's scroll. */
  function loop() {
    if (running) return; running = true;
    (function tick(now) {
      if (document.hidden || reduce) { running = false; return; }
      if (!phone || now - last >= 30) frame(now);
      requestAnimationFrame(tick);
    })(performance.now());
  }
  if (motion && motion.addEventListener) motion.addEventListener('change', function () {
    reduce = motion.matches;
    if (!logoReady) return;
    if (reduce) frame(performance.now()); else { last = performance.now(); loop(); }
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !reduce && logoReady) { last = performance.now(); loop(); } });
})();
