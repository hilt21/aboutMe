// Small evergreen cuttings, drawn once onto the paper.
export function printPaper(c: HTMLCanvasElement) {
  const ctx = c.getContext('2d', {willReadFrequently: true})!,
    d = Math.min(devicePixelRatio, 1.6),
    w = innerWidth,
    h = innerHeight;
  c.width = w * d;
  c.height = h * d;
  ctx.scale(d, d);
  let seed = 1225;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const tau = Math.PI * 2;
  function dot(x: number, y: number, r: number, col: string | CanvasGradient) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
  }
  function brush(x: number, y: number, a: number, b: number, width: number, col: string) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + a) / 2 + 1.4, (y + b) / 2 + 2, a, b);
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  let wash = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.hypot(w, h) * 0.58);
  wash.addColorStop(0, '#fffefa');
  wash.addColorStop(0.64, '#f9f8f2');
  wash.addColorStop(1, '#e8e9df');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 4000; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = 3 + rand() ** 4 * 50;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#ffffffed');
    g.addColorStop(0.64, '#ffffff97');
    g.addColorStop(1, '#ffffff00');
    dot(x, y, r, g);
  }
  function twig(x: number, y: number, angle: number, len: number, width: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    brush(0, 0, len, 0, 2.5, '#685638');
    const palette = [
      '#254c37',
      '#204936',
      '#3c6749',
      '#41694d',
      '#648262',
      '#1e493e',
      '#8b9e72',
      '#254939',
    ];
    for (let i = 0; i < len * 2; i++) {
      const s = rand(),
        z = len * s,
        j = i % 2 ? 1 : -1,
        l = width * (0.34 + 0.74 * rand()) * (1 - 0.46 * s),
        a = j * (0.32 + rand() * 1.18) * (1 - 0.72 * s ** 5);
      const X = z + Math.cos(a) * l,
        Y = Math.sin(a) * l;
      ctx.globalAlpha = 0.45 + 0.5 * rand();
      brush(
        z,
        -1.5 * Math.sin(s * Math.PI),
        X,
        Y,
        0.72 + rand() * 1.9,
        palette[Math.floor(rand() * palette.length)],
      );
      if (rand() < 0.24) brush(X - 3, Y, X + 1, Y, 0.75, '#fffbea');
    }
    ctx.restore();
  }
  function corner() {
    twig(-10, 2, 0.19, 290, 35);
    twig(75, 20, 0.02, 139, 27);
    twig(128, 29, 0.57, 100, 28);
    twig(-10, 25, 1.32, 204, 36);
    twig(8, 60, 1.64, 112, 28);
    twig(19, 84, 0.95, 99, 30);
    twig(0, 7, 0.76, 141, 39);
    twig(28, 27, 0.44, 92, 30);
    for (let i = 0; i < 44; i++) {
      const a = rand() * 1.57,
        l = 106 + rand() * 190;
      dot(Math.cos(a) * l, Math.sin(a) * l, rand() ** 2 * 2 + 0.4, '#bc8a3fb5');
    }
    for (const [x, y, r] of [
      [79, 60, 10],
      [58, 65, 9],
      [72, 80, 11],
      [100, 49, 6],
      [42, 98, 5],
      [122, 72, 7],
    ]) {
      let g = ctx.createRadialGradient(x - 3, y - 4, 1, x, y, r);
      g.addColorStop(0, '#ff8a5a');
      g.addColorStop(0.3, '#d94429');
      g.addColorStop(0.81, '#aa2417');
      g.addColorStop(1, '#76211c');
      dot(x + 1, y + 3, r + 1, '#15261350');
      dot(x, y, r, g);
      dot(x - 2, y - 3, r * 0.16, '#ffd8aa');
      dot(x + 3, y + 2, r * 0.13, '#5f251a');
    }
  }
  const scale = Math.min(1.24, w / 1130, h / 810);
  ctx.save();
  ctx.scale(scale, scale);
  corner();
  ctx.restore();
  ctx.save();
  ctx.translate(w, h);
  ctx.scale(-scale * 0.82, -scale * 0.82);
  corner();
  ctx.restore();
  const noise = ctx.getImageData(0, 0, c.width, c.height),
    p = noise.data;
  for (let i = 0; i < p.length; i += 4) {
    const n = 8 * (rand() - 0.5);
    p[i] += n;
    p[i + 1] += n;
    p[i + 2] += n;
  }
  ctx.putImageData(noise, 0, 0);
}
