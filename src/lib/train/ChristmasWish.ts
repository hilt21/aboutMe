import * as THREE from 'three';
import {printPaper} from './WishPaper';
import {advanceWish, readyAt, returnAt, endAt} from './WishTime';
import {reducedMotion} from './MotionPreference';

const clamp = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t,
  TAU = Math.PI * 2;
const point = (x: number, y: number) => new THREE.Vector2(x, y);
function center(el: HTMLElement) {
  const b = el.getBoundingClientRect();
  return point(b.left + b.width * 0.5, b.top + b.height * 0.5);
}
// Every row describes one change of direction. Sweep is the crown of each arc.
const turns = [
  [0, 99, 0],
  [6, 118, 0],
  [-15, 136, 0],
  [29, 159, -3],
  [-39, 186, -1],
  [47, 215, -7],
  [-59, 246, -1],
  [70, 284, -7],
  [-80, 315, -11],
  [99, 348, -2],
  [-106, 382, -4],
  [118, 417, -9],
  [-125, 454, -2],
  [139, 488, -10],
  [-154, 532, 0],
  [168, 565, -13],
  [-179, 605, -2],
  [191, 629, -18],
  [-201, 660, -9],
  [214, 694, -17],
  [-224, 727, -22],
];
function trace() {
  const pts: {pos: THREE.Vector2; s: number; w: number; n: THREE.Vector2; t: number}[] = [],
    times: number[] = [];
  let length = 0,
    time = 0;
  const path = new THREE.CurvePath<THREE.Vector2>();
  let p = point(turns[0][0], turns[0][1]);
  for (let i = 1; i < turns.length; i++) {
    const [x, y, sweep] = turns[i],
      d = Math.sign(x),
      span = Math.abs(x - p.x);
    const r = i === turns.length - 1 ? 0 : Math.min(16, span * 0.25 + 4);
    const end = point(x - d * r, y - r * 0.58);
    path.add(
      new THREE.CubicBezierCurve(
        p,
        point(p.x + d * span * 0.25, mix(p.y, y, 0.28) + sweep),
        point(x - d * span * 0.28, y + sweep - Math.min(7, span * 0.07)),
        end,
      ),
    );
    if (r) {
      p = point(x - d * r, y + r * 0.58);
      path.add(
        new THREE.CubicBezierCurve(
          end,
          point(x + d * r * 0.4, y - r * 0.2),
          point(x + d * r * 0.3, y + r * 0.18),
          p,
        ),
      );
    }
  }
  for (const curve of path.curves) {
    const n = Math.ceil(curve.getLength() / 1.15);
    for (let i = pts.length ? 1 : 0; i <= n; i++) {
      const pos = curve.getPointAt(i / n);
      if (pts.length) {
        const ds = pos.distanceTo(pts.at(-1)!.pos);
        length += ds;
        time +=
          ds * (1 + 1.8 * (1 - Math.abs(curve.getTangentAt(i / n).x)) + 0.8 * clamp((280 - pos.y) / 180));
      }
      const w =
        (2.6 + 11.85 * ease((pos.y - 96) / 162) + 2.9 * ease(pos.y / 500)) *
        (0.94 + 0.09 * Math.sin(length * 0.024) + 0.05 * Math.sin(length * 0.049));
      pts.push({pos, s: length, w, n: point(0, 0), t: 0});
      times.push(time);
    }
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      tangent = pts[Math.min(pts.length - 1, i + 2)].pos
        .clone()
        .sub(pts[Math.max(0, i - 2)].pos)
        .normalize();
    a.n.set(-tangent.y, tangent.x);
    a.w *= 1 - 0.28 * (1 - Math.abs(tangent.x));
    const lift = clamp(1 - (length - a.s) / 107);
    a.w *= 1 - 0.8 * lift ** 2;
    a.t = times[i] / time;
  }
  return pts;
}
const path = trace(),
  L = path.at(-1)!.s;
function at(t: number) {
  let i = 0,
    j = path.length - 1;
  while (i + 1 < j) {
    const k = (i + j) >> 1;
    if (path[k].t < t) i = k;
    else j = k;
  }
  const a = path[i],
    b = path[j],
    u = clamp((t - a.t) / (b.t - a.t));
  return {pos: a.pos.clone().lerp(b.pos, u), s: mix(a.s, b.s, u)};
}

export function openWish(
  media: MediaQueryList,
  anchor: () => {x: number; y: number},
  drive: (time: number) => void,
  onClose: () => void,
) {
  const zh = document.documentElement.lang.startsWith('zh');
  const dialog = document.createElement('dialog');
  dialog.className = 'christmas-wish';
  dialog.setAttribute('aria-label', zh ? '圣诞快乐' : 'Merry Christmas');
  const sheet = document.createElement('div');
  sheet.className = 'wish-paper';
  const paper = document.createElement('canvas');
  sheet.append(paper);
  const canvas = document.createElement('canvas');
  const light = document.createElement('canvas');
  const fx = light.getContext('2d')!;
  const greeting = document.createElement('div');
  greeting.className = 'wish-greeting';
  const title = document.createElement('div');
  title.lang = 'en';
  title.textContent = 'Merry Christmas';
  const message = document.createElement('p');
  message.textContent = zh ? '愿你一路平安，岁岁欢喜' : 'Wishing you safe travels and a joyful new year';
  greeting.append(title, message);
  const send = document.createElement('button');
  send.className = 'wish-send';
  send.type = 'button';
  send.hidden = true;
  send.textContent = zh ? '点击画面，送金星回礼盒' : 'Tap anywhere to return the star to the gift';
  const portrait = document.querySelector<HTMLElement>('.holiday-portrait')!;
  const original = portrait.querySelector<HTMLElement>('.puff')!;
  let puff = original;
  let cameo: HTMLElement | undefined;
  dialog.append(sheet, canvas, light, greeting, send);
  let W: number, H: number, unit: number, y0: number;
  function parcelLight() {
    const {x, y} = anchor();
    return point(x, y);
  }
  let seed = 20261225;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function paint() {
    const pos = [],
      uv = [],
      idx = [];
    for (let i = 0; i < path.length; i++) {
      const {pos: p, n, s, w} = path[i];
      for (let sign of [-1, 1]) {
        const off = sign * w * 1.35;
        pos.push(p.x + n.x * off, -p.y - n.y * off, Math.sin(s * 0.016) * 2);
        uv.push(s, sign * 1.35);
      }
      let k = i * 2;
      if (i) idx.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geom.setIndex(idx);
    const noise = new THREE.DataTexture(
      Uint8Array.from({length: 256 * 256}, () => rand() * 255),
      256,
      256,
      THREE.RedFormat,
    );
    noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
    noise.minFilter = noise.magFilter = THREE.LinearFilter;
    noise.needsUpdate = true;
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      forceSinglePass: true,
      uniforms: {grain: {value: noise}, tip: {value: 0}, len: {value: L}, fade: {value: 0}},
      vertexShader: `
    varying vec2 stroke,xy;
    void main(){
      stroke=uv; xy=vec2(position.x,-position.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `
    uniform sampler2D grain;
    uniform float tip, len, fade;
    varying vec2 stroke,xy;
    float n(vec2 a){return texture2D(grain,a/256.).r;}
    void main(){
      float s=stroke.x, v=stroke.y;
      float fiber=n(vec2(s*.013,v*60.));
      float ridge=n(vec2(s*.038,v*24.));
      float tooth=n(xy*1.85);
      float mottle=n(xy*.18);
      float pools=n(xy*.044)+.42*n(xy*.32)+.25*tooth;
      float dry=1.-smoothstep(.0,148.,len-s);
      float edge=abs(v)+.23*(fiber-.5)+.135*(tooth-.5)+.14*(mottle-.5)+.14*(ridge-.5);
      float alpha=1.-smoothstep(.93,1.04,edge);
      float front=tip-s+12.*(fiber-.5)+6.*(tooth-.5)+3.*(ridge-.5)-v*v*4.;
      alpha*=smoothstep(-1.,2.,front);
      alpha*=smoothstep(.02,.24,fiber+.35*ridge+.26*tooth-.66*dry-.28*max(0.,edge-.64));
      float salt=smoothstep(1.07,1.37,pools+.16*tooth);
      float top=1.-smoothstep(100.,310.,xy.y);
      float value=.21*pools+.18*ridge+.13*fiber+.10*tooth+.18*top+.13*edge+.05*dry;
      vec3 hue=mix(vec3(.03,.140,.039),vec3(.192,.35,.11),value);
      hue+=vec3(.075,.10,.07)*(fiber-.6)+.13*salt;
      hue+=.11*max(0.,edge-.6);
      alpha*=clamp(1.09-.34*top-.32*salt-.11*tooth-.11*edge,.0,1.);
      float frost=n(xy*.53)+.22*mottle+.31*tooth;
      alpha*=1.-smoothstep(1.29,1.43,frost);
      alpha*=1.-smoothstep(.72,1.3,fade*1.48+.35*(tooth+mottle-1.)+.24*xy.y/720.);
      gl_FragColor=vec4(hue,alpha);
    }`,
    });
    const mesh = new THREE.Mesh(geom, material);
    mesh.renderOrder = 1;
    return mesh;
  }

  // Screen-facing snow at different depths, lit specks in the paint and sparks at the nib.
  function snowField() {
    const pos: number[] = [],
      data: number[] = [];
    function add(x: number, y: number, z: number, kind: number, size: number, phase: number) {
      pos.push(x, -y, z);
      data.push(kind, size, phase, rand());
    }
    for (let i = 0; i < 450; i++) add(rand(), rand(), rand() * 240 - 90, 0, 1 + rand() ** 4 * 13, rand());
    for (let i = 0; i < 30; i++) add(rand(), rand(), 200, 0, 16 + rand() * 59, rand());
    for (let i = 0; i < 2200; i++) {
      const a = path[Math.floor(rand() * path.length)],
        off = (rand() - 0.5) * 2.15 * a.w;
      add(a.pos.x + off * a.n.x, a.pos.y + off * a.n.y, 6, 1, 0.5 + rand() ** 4 * 4.7, a.s);
    }
    for (let i = 0; i < 48; i++) {
      const a = path[Math.floor(((i + rand()) / 48) * path.length)];
      add(a.pos.x, a.pos.y - 4, 9, 2, 2 + rand() * 4, a.s);
    }
    for (let i = 0; i < 1500; i++) {
      const a = path[Math.floor(rand() * path.length)];
      add(a.pos.x + (rand() - 0.5) * 24, a.pos.y + (rand() - 0.5) * 26, 13, 3, 1 + rand() ** 3 * 6, a.s);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('info', new THREE.Float32BufferAttribute(data, 4));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        res: {value: point(1, 1)},
        offsetY: {value: 0},
        scale: {value: 1},
        sec: {value: 0},
        fade: {value: 0},
        tip: {value: 0},
        lit: {value: 0},
        alpha: {value: 0},
        drift: {value: point(0, 0)},
      },
      vertexShader: `
   attribute vec4 info;
   uniform float sec,fade,tip,scale,lit,alpha,offsetY;
   uniform vec2 res,drift;
   varying vec4 color;
   varying float mode;
   void main(){
     vec3 p=position;mode=info.x;float size=info.y, t=info.z,k=info.w;
     float wave=sin(sec*2.6+80.*k);
     color=vec4(1.,.997,.957,1.);
     if(mode<.5){
       float depth=(p.z+90.)/240.;
       p.xy=(fract(p.xy+vec2(.016*wave,-sec*(.019+.045*k)))-.5)*res;
       p.xy+=drift*(depth-.3)*13.;
       color.a=alpha*(.4+.47*depth);
       if(size>14.)color.a*=.49;
     }else{
       color.a=step(t,tip)*(1.-fade);
       if(mode<1.5){
         color.a*=(.17+.7*k)*(.8+.2*wave);
       }else if(mode<2.5){
         color=vec4(1.,.82,.36,color.a*smoothstep(k,k+.12,lit));
         size*=4.+wave*1.2;
       }else{
         float f=clamp((fade-k*.42)*1.58,0.,1.);
         color.a=sin(f*3.14159)*.84;
         p.y-=f*(65.+k*184.);p.x+=f*(sin(k*382.)*95.+56.);
       }
       p.y+=offsetY;
     }
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     gl_PointSize=max(1.,size*scale);
   }`,
      fragmentShader: `
   varying vec4 color;
   varying float mode;
   void main(){
     vec2 q=(gl_PointCoord-.5)*2.;
     float d=length(q);
     float a=1.-smoothstep(mode<.5?.04:.62,1.,d);
     vec3 c=color.rgb;
     if(mode>1.5&&mode<2.5){
       float star=max(0.,1.-(abs(q.x*q.y)*32.+d));
       a=.45*exp(-4.*d*d)+.94*star+1.-smoothstep(.15,.26,d);
       c=mix(c,vec3(1.,1.,.94),1.-smoothstep(.1,.27,d));
     }
     gl_FragColor=vec4(c,color.a*a);
   }`,
    });
    const m = new THREE.Points(geo, mat);
    m.frustumCulled = false;
    m.renderOrder = 2;
    return m;
  }

  function makeStar() {
    const geometry = new THREE.BufferGeometry(),
      pos = [],
      colors = [];
    const facet = (i: number) => {
      const a = Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? 0.46 : 1;
      return [Math.cos(a) * r, Math.sin(a) * r, i % 2 ? 0.17 : 0];
    };
    for (let i = 0; i < 10; i++) {
      pos.push(0, 0, 0.48, ...facet(i), ...facet(i + 1));
      const c = new THREE.Color(
        [
          0xffe692, 0xc3771f, 0xffd066, 0xe49725, 0xffeca3, 0xca791d, 0xffc153, 0xb36b27, 0xfff4a3,
          0xf1b737,
        ][i],
      );
      colors.push(...c, ...c, ...c);
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const m = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthTest: false,
        side: THREE.DoubleSide,
      }),
    );
    m.renderOrder = 3;
    return m;
  }

  let renderer: THREE.WebGLRenderer | undefined;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1800);
  const group = new THREE.Group();
  let stroke: ReturnType<typeof paint>,
    stars: ReturnType<typeof makeStar>,
    snow: ReturnType<typeof snowField>;
  const gl = canvas.getContext('webgl2', {alpha: true, antialias: true, powerPreference: 'low-power'});
  if (gl) {
    renderer = new THREE.WebGLRenderer({canvas, context: gl, alpha: true, antialias: true});
    camera.position.z = 800;
    stroke = paint();
    stars = makeStar();
    snow = snowField();
    group.add(stroke);
    scene.add(group, stars, snow);
  }
  const start = parcelLight();
  function resize() {
    printPaper(paper);
    // When the sticky rail has scrolled past the portrait, show its hat for the return.
    const offscreen = original.getBoundingClientRect().top < 0;
    if (offscreen && !cameo) {
      cameo = portrait.cloneNode(true) as HTMLElement;
      cameo.classList.add('wish-portrait');
      cameo.setAttribute('aria-hidden', 'true');
      dialog.insertBefore(cameo, canvas);
      puff = cameo.querySelector<HTMLElement>('.puff')!;
    } else if (!offscreen && cameo) {
      cameo.remove();
      cameo = undefined;
      puff = original;
    }
    W = innerWidth;
    H = innerHeight;
    const dpi = Math.min(2, devicePixelRatio, Math.sqrt(3800000 / W / H));
    unit = Math.max(0.01, Math.min((H - (H < 470 ? 38 : 60)) / 910, W / 548));
    y0 = (H - 910 * unit - (H < 470 ? 32 : 48)) * 0.5;
    greeting.style.top = y0 + 748 * unit + 'px';
    greeting.style.fontSize = 69 * unit + 'px';
    light.width = W * dpi;
    light.height = H * dpi;
    fx.setTransform(dpi, 0, 0, dpi, 0, 0);
    if (renderer) {
      renderer.setPixelRatio(dpi);
      renderer.setSize(W, H, false);
      camera.left = -W / 2 / unit;
      camera.right = -camera.left;
      camera.top = H / 2 / unit;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      group.position.y = H / 2 / unit - y0 / unit;
      snow.material.uniforms.res.value.set(W / unit, H / unit);
      snow.material.uniforms.offsetY.value = group.position.y;
      snow.material.uniforms.scale.value = unit * dpi;
    }

    const width = Math.max(title.scrollWidth, message.scrollWidth);
    if (width > W) greeting.style.fontSize = (69 * unit * W) / width + 'px';
  }
  const screen = (p: THREE.Vector2) => point(W * 0.5 + p.x * unit, y0 + p.y * unit);
  function bez(a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2, d: THREE.Vector2, t: number) {
    return new THREE.CubicBezierCurve(a, b, c, d).getPoint(ease(t));
  }
  const bottom = path.at(-1)!.pos;
  function starAt(t: number) {
    const top = screen(path[0].pos),
      crown = screen(point(0, 73));
    if (t < 1.18)
      return bez(
        start,
        point(Math.min(W - 12, start.x + unit * 108), Math.max(16, start.y - 170 * unit)),
        screen(point(-92, 53)),
        top,
        t / 1.18,
      );
    if (t < 5.52) return screen(at(progress(t)).pos);
    if (t < 6.68)
      return bez(
        screen(bottom),
        screen(point(-337, 603)),
        screen(point(-176, 146)),
        crown,
        (t - 5.52) / 1.16,
      );
    if (t < 9.22) return crown;
    const hat = center(puff);
    if (t < 10.15)
      return bez(
        crown,
        screen(point(150, 60)),
        point(Math.max(12, hat.x - 84), Math.max(14, hat.y - 68)),
        hat,
        (t - 9.22) / 0.93,
      );
    const end = parcelLight();
    return bez(
      hat,
      point(hat.x + 46, Math.max(14, hat.y - 82)),
      point(end.x - 86, Math.max(14, end.y - 124)),
      end,
      (t - 10.15) / 0.85,
    );
  }
  function progress(t: number) {
    const u = clamp((t - 1.18) / 4.34);
    return mix(u, ease(u), 0.47);
  }
  function halo(x: number, y: number, r: number, alpha: number) {
    const g = fx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#fff7ae');
    g.addColorStop(0.16, '#ffd35bab');
    g.addColorStop(0.5, '#ffb0274a');
    g.addColorStop(1, '#f0be3400');
    fx.globalAlpha = alpha;
    fx.fillStyle = g;
    fx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function fleck(x: number, y: number, r: number, c: string, opacity: number) {
    fx.globalAlpha = opacity;
    fx.fillStyle = c;
    fx.beginPath();
    fx.arc(x, y, r, 0, TAU);
    fx.fill();
  }
  function glimmer(t: number, p: THREE.Vector2, r: number, opacity: number) {
    fx.clearRect(0, 0, W, H);
    if (!reducedMotion(media) && (t < 7.14 || t > 9.22)) {
      for (let i = 1; i < 78; i++) {
        const u = i / 78,
          a = t - u * (t > 5.52 ? 0.51 : 0.24);
        if (a < 0 || (a > 7.1 && a < 9.22)) continue;
        const v = starAt(a),
          x = v.x + unit * Math.sin(i * 77.1) * u * 21,
          y = v.y + unit * (Math.cos(i * 57.4) * u * 17 + u * u * 16);
        fleck(
          x,
          y,
          unit * (0.85 + 1.46 * Math.sin(i * 83) ** 2) * (1 - u * 0.78),
          i % 3 ? '#dfa238' : '#fff6b0',
          (1 - u) * opacity,
        );
      }
    }
    halo(p.x, p.y, r * 2.72, 0.59 * opacity);
    if (t >= 1.16 && t <= 5.55) fleck(p.x, p.y, r * 0.52, '#fffcca', opacity);
    if (t > 10.15) {
      const q = center(puff),
        s = (t - 10.15) / 0.85;
      for (let i = 0; i < 18; i++)
        fleck(
          q.x + Math.sin(i * 4) * s * 56,
          q.y + s * s * 96 - 27 * s * (i % 4),
          1 + (i % 3),
          '#fff',
          1 - s,
        );
    }
    fx.globalAlpha = 1;
  }

  // Keep the same path and timing on browsers without a WebGL 2 context.
  function fallback(t: number, s: number, fade: number, p: THREE.Vector2, r: number, opacity: number) {
    fx.save();
    fx.translate(W / 2, y0);
    fx.scale(unit, unit);
    fx.lineCap = 'round';
    fx.globalAlpha = 1 - fade;
    for (let i = 0; i < path.length; i++) {
      const a = path[i];
      if (a.s > s) break;
      fx.fillStyle = '#214820';
      fx.beginPath();
      fx.arc(a.pos.x, a.pos.y, a.w * 0.91, 0, TAU);
      fx.fill();
    }
    for (let i = 0; i < path.length; i += 2) {
      const a = path[i];
      if (a.s > s) break;
      const x = a.pos.x + a.n.x * a.w * Math.sin(i * 23),
        y = a.pos.y + a.n.y * a.w * Math.sin(i * 23);
      fleck(x, y, 1.5 + Math.sin(i * 496), '#fff', (0.34 + 0.3 * Math.cos(i * 35)) * (1 - fade));
      if (i % 108 === 0 && t > 6.65) fleck(x, y, 2.5, '#ffd478', 1 - fade);
    }
    fx.restore();
    halo(p.x, p.y, r * 2, opacity);
    fx.save();
    fx.translate(p.x, p.y);
    fx.globalAlpha = opacity;
    fx.fillStyle = '#edac38';
    fx.beginPath();
    for (let i = 0; i < 10; i++) {
      const d = r * (i % 2 ? 0.48 : 1),
        u = (i * Math.PI) / 5;
      fx.lineTo(Math.sin(u) * d, -Math.cos(u) * d);
    }
    fx.fill();
    fx.restore();
  }

  let x = 0,
    y = 0,
    aimX = 0,
    aimY = 0;
  function render(t: number) {
    const v = progress(t),
      s = at(v).s + ease((t - 5.45) / 0.08) * 16,
      fade = ease((t - returnAt) / 1.13);
    const cover = ease((t - 0.13) / 0.92) * (1 - ease((t - 9.15) / 0.9));
    const alpha = ease(t / 0.22) * (1 - ease((t - 10.68) / 0.32));
    const size =
      (11 -
        5 * ease((t - 0.85) / 0.47) +
        20 * ease((t - 5.5) / 1.18) +
        5 * Math.exp(-(((t - 6.69) / 0.13) ** 2)) -
        16 * ease((t - 9.22) / 0.89)) *
      unit;
    if (t < 1.16 || t >= 9.1) {
      drive(t);
    }
    const p = starAt(t);
    sheet.style.opacity = String(cover);
    if (cameo) cameo.style.opacity = String(ease((t - 9.15) / 0.64) * (1 - ease((t - 10.38) / 0.53)));
    greeting.style.opacity = String(ease((t - 5.67) / 0.4) * (1 - ease((t - returnAt) / 0.72)));
    title.style.clipPath = 'inset(0 ' + 100 * (1 - ease((t - 5.68) / 1.5)) + '% 0 0)';
    message.style.opacity = String(ease((t - 7.03) / 0.55));
    const dt = Math.max(0, t - 10.15);
    puff.style.rotate = 32 * Math.sin(dt * 18) * Math.exp(-dt * 4.7) + 'deg';
    glimmer(t, p, size, alpha);
    if (renderer) {
      const ink = stroke.material.uniforms;
      stroke.visible = t >= 1.18 && fade < 1;
      ink.tip.value = s;
      ink.fade.value = fade;
      group.rotation.y = 0.033 * x * ease((t - 5.5) / 1);
      const f = snow.material.uniforms;
      f.sec.value = weather;
      f.fade.value = fade;
      f.tip.value = s;
      f.alpha.value = cover;
      f.lit.value = 1.15 * ease((t - 6.48) / 1.24);
      f.drift.value.set(x, y);
      stars.position.set((p.x - W * 0.5) / unit, (H * 0.5 - p.y) / unit, 48);
      stars.scale.setScalar(size / unit);
      stars.rotation.y = 0.24 * Math.sin(4 * weather) + x * 0.22;
      stars.rotation.z =
        t < 6.68
          ? -0.4 * Math.sin(3 * t) * (1 - ease((t - 5.9) / 0.78))
          : 0.04 * Math.sin((weather - 6.68) * 3);
      stars.material.opacity = alpha;
      renderer.render(scene, camera);
    } else fallback(t, s, fade, p, size, alpha);
  }
  let frame = 0,
    time = 0,
    weather = 0,
    prev = 0,
    closed = false;
  const events = new AbortController();
  const options = {signal: events.signal};
  function close() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frame);
    events.abort();
    dialog.close();
    dialog.remove();
    original.style.rotate = '';
    if (renderer) {
      stroke.material.uniforms.grain.value.dispose();
      for (const object of [stroke, stars, snow]) {
        object.geometry.dispose();
        object.material.dispose();
      }
      renderer.dispose();
      renderer.forceContextLoss();
    }
    onClose();
  }
  function tick(now: number) {
    const delta = prev ? Math.min(0.08, (now - prev) / 1000) : 0;
    prev = now;
    weather += delta;
    time = advanceWish(time, delta);
    if (time >= endAt) {
      close();
      return;
    }
    x = mix(x, aimX, 0.1);
    y = mix(y, aimY, 0.1);
    render(time);
    if (time === readyAt && send.hidden) {
      send.hidden = false;
      send.focus({preventScroll: true});
    }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    prev = 0;
    if (document.hidden) return;
    if (reducedMotion(media)) {
      if (time >= returnAt) {
        close();
        return;
      }
      weather = time = readyAt;
      render(time);
      send.hidden = false;
      send.focus({preventScroll: true});
    } else frame = requestAnimationFrame(tick);
  }
  send.onclick = () => {
    if (time !== readyAt) return;
    if (reducedMotion(media)) {
      close();
      return;
    }
    send.hidden = true;
    time = returnAt;
  };
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  dialog.onpointermove = (e) => {
    aimX = e.clientX / W - 0.5;
    aimY = 0.5 - e.clientY / H;
  };
  window.addEventListener(
    'resize',
    () => {
      resize();
      render(time);
    },
    options,
  );
  document.addEventListener('visibilitychange', resume, options);
  media.addEventListener('change', resume, options);
  canvas.addEventListener('webglcontextlost', close, options);
  try {
    document.body.append(dialog);
    dialog.showModal();
    resize();
    resume();
  } catch (error) {
    close();
    throw error;
  }
  return close;
}
