import {CYCLE_SECONDS as cycle} from './TrainAnimator';

type Ink = string | CanvasGradient;

export function createChristmasScene(canvas: HTMLCanvasElement, locomotive: HTMLImageElement) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D unavailable');
  const brush = context;
  const horizon = 67;
  const treeScale = .685;
  const paths = new Map<string, Path2D>();
  const launch = 5.2;
  const landing = 7.7;
  const margin = 96;
  const tipOffset = 91;
  const tau = 2 * Math.PI;
  const wheels = [[-62, 8], [-35, 8], [3, 9], [25, 9], [50, 9]];
  const mod = (value: number, period: number) => (value % period + period) % period;
  const noise = (index: number) => mod(Math.sin(index * 127.1 + 311.7) * 43758.5453, 1);
  const clamp = (value: number) => Math.max(0, Math.min(1, value));

  function ease(value: number) {
    const amount = clamp(value);
    return amount * amount * (3 - 2 * amount);
  }
  let width: number, skyHeight: number, density: number, treeBase: number, scale: number;

  function oval(left: number, top: number, radius: number, height: number, color: Ink) {
    brush.fillStyle = color;
    brush.beginPath();
    brush.ellipse(left, top, radius, height, 0, 0, tau);
    brush.fill();
  }

  function line(start: number, top: number, end: number, bottom: number, color: Ink, weight: number) {
    brush.beginPath();
    brush.moveTo(start, top);
    brush.lineTo(end, bottom);
    brush.strokeStyle = color;
    brush.lineWidth = weight;
    brush.stroke();
  }

  function paint(path: string, fill: Ink | null, stroke?: Ink, weight = 1) {
    let shape = paths.get(path);
    if (!shape) {
      shape = new Path2D(path);
      paths.set(path, shape);
    }
    if (fill) {
      brush.fillStyle = fill;
      brush.fill(shape);
    }
    if (stroke) {
      brush.strokeStyle = stroke;
      brush.lineWidth = weight;
      brush.stroke(shape);
    }
  }

  function tint(left: number, top: number, right: number, bottom: number, ...colors: string[]) {
    const gradient = brush.createLinearGradient(left, top, right, bottom);
    colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
    return gradient;
  }

  function halo(left: number, top: number, radius: number, color: string, opacity = 1) {
    if (opacity <= 0) return;
    const gradient = brush.createRadialGradient(left, top, 0, left, top, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color + '00');
    const alpha = brush.globalAlpha;
    brush.globalAlpha *= opacity;
    oval(left, top, radius, radius, gradient);
    brush.globalAlpha = alpha;
  }

  function light(left: number, top: number, radius: number, strength: number) {
    if (strength <= 0) return;
    halo(left, top, radius * 5, '#ffbb39', strength * .92);
    const alpha = brush.globalAlpha;
    brush.globalAlpha *= strength;
    oval(left, top, radius * 1.3, radius * 1.3, '#ffa839');
    oval(left, top, radius, radius, '#fffcce');
    brush.globalAlpha = alpha;
  }

  function sparkle(left: number, top: number, size: number, color: Ink) {
    brush.save();
    brush.translate(left, top);
    brush.scale(size, size);
    paint('M0-1.3 Q.07-.1 .85 0 Q.07.1 0 1.3 Q-.07.1-.85 0 Q-.07-.1 0-1.3Z', color);
    brush.restore();
  }

  function distance(time: number) {
    const approach = (width * .59 + margin - tipOffset) / (launch - 1);
    const departure = (width * .41 + margin + tipOffset - .7 * approach) / (8.18 - launch - .7);
    const after = Math.max(0, time - launch);
    const boost = after < 1.4 ? after * after / 2.8 : after - .7;
    return approach * (time - 1) + (departure - approach) * boost;
  }

  function fir(center: number, ground: number, height: number, opacity: number, lit = 0) {
    brush.save();
    brush.translate(center, ground);
    brush.scale(height / 42, height / 42);
    brush.globalAlpha = opacity;
    line(0, 0, 0, -32, '#6b5543', 2.2);
    for (let tier = 0; tier < 4; tier++) {
      brush.save();
      brush.translate(0, -4 - tier * 7.6);
      brush.scale(1 - .155 * tier, 1 - .087 * tier);
      paint('M0-20Q-4-10-12-1l4-.8L-9 0l6-1 3 2 5-2 5 1-1-1 3 .5Q4-11 0-20Z',
        ['#284e54','#33645d','#3c7769','#508577'][tier]);
      paint('M0-20Q5-10 11-3L7-3Q4-2 2-5L0-3Q-3-2-5-5L-11-3Q-4-11 0-20Z','#d0e3ea');
      paint('M0-21Q5-11 10-4Q5-4 3-6Q1-3-3-6L-10-4Q-4-11 0-21Z','#fcfdf9');
      brush.restore();
      if (lit > 0) {
        for (let bulb = 0; bulb < 4 - tier; bulb++) {
          light((bulb - (3 - tier) / 2) * 5, -6 - tier * 7.6 + Math.sin(bulb + tier) * .9, .95, lit);
        }
      }
    }
    brush.restore();
  }

  function valley() {
    const sky = tint(0, -horizon, 0, 0, '#f7f6f200', '#dfe7ec', '#94b2cd', '#688faa', '#deedf1');
    brush.fillStyle = sky;
    brush.fillRect(0, -horizon, width, horizon);
    for (let index = 0; index < width / 14; index++) {
      const left = noise(10 + index) * width;
      const top = -(noise(32 + index) * .58 + .22) * horizon;
      sparkle(left, top, .8 + noise(79 + index) * 1.25, index % 3 ? '#ffffffb8' : '#ffeabe');
    }
    const ridgeHeight = 23;
    for (let layer = 0; layer < 2; layer++) {
      brush.beginPath();
      brush.moveTo(0, 0);
      for (let left = 0; left <= width + 2; left += 2) {
        const ridge = .83 + .14 * Math.sin(left * .029 + layer * 4) + .09 * Math.sin(left * .053) + .04 * noise(left);
        brush.lineTo(left, -ridgeHeight * (ridge - layer * .22));
      }
      brush.lineTo(width, 0);
      brush.fillStyle = layer ? '#dce9ec' : '#c7dbe4';
      brush.fill();
    }
    for (let index = 0; index < width / 6; index++) {
      const left = index * 6 + noise(index) * 4;
      const top = -10 - (15 + 12 * Math.sin(left * .05)) * (.3 + noise(index + 73));
      brush.fillStyle = index % 2 ? '#6993a052' : '#7297a448';
      brush.beginPath();
      brush.moveTo(left - 7, -6);
      brush.lineTo(left, top);
      brush.lineTo(left + 7, -6);
      brush.fill();
    }
    for (const [position, size] of [[.022, 26], [.052, 43], [.228, 39], [.254, 28], [.325, 26], [.561, 35], [.61, 46], [.758, 33], [.815, 45], [.96, 37], [.987, 52]]) {
      fir(position * width, -7, size * .77, .48);
    }
    brush.beginPath();
    brush.moveTo(0, 0);
    brush.lineTo(0, -14);
    brush.bezierCurveTo(width * .23, -3, width * .37, -24, width * .62, -9);
    brush.bezierCurveTo(width * .8, -10, width * .96, -23, width, -12);
    brush.lineTo(width, 0);
    brush.fillStyle = '#edf5f8';
    brush.fill();
  }

  function chalet(left: number, scale: number, lit: number, time: number, blue: boolean, annex: boolean) {
    brush.save();
    brush.translate(left, -8);
    brush.scale(scale, scale);
    for (let puff = 0; puff < 4; puff++) {
      const age = mod(puff / 4 + time * .3, 1);
      const size = 1 + age * 4.5;
      brush.globalAlpha = (1 - age) * .62;
      oval(10 - 20 * age * age, -43 - age * 17, size * 1.3, size, '#f1fcff');
    }
    brush.globalAlpha = 1;
    if (annex) {
      paint('M-32-17l16-7v23h-16Z','#43707d');
      paint('M-36-19l21-11v7l-20 8Z','#394c59');
      paint('M-36-22l22-10v7l-12 4q-4 4-6 2l-5 2Z','#fffefa');
      brush.fillStyle = lit > .6 ? '#ffc65d' : '#375161';
      brush.fillRect(-29,-14,7,9);
      halo(-25.5,-10,10,'#ffb338',lit);
      line(-26,-14,-26,-5,'#405261',.8);
      line(-29,-11,-22,-11,'#405261',.8);
      line(-30,-5,-21,-5,'#f7ffff',1.4);
    }
    paint('M8-41h5v18H8z', '#804944');
    paint('M7-42q3-2 7 0v2H7z','#fbfdff');
    paint('M-18-23L0-40l18 17V0h-36Z',blue ? '#50808b' : '#b06147');
    paint('M-18-23L0-40l18 17v5L0-34l-18 16ZM-18-5h36V0h-36Z',blue ? '#335760' : '#81483e');
    for (const column of [-16, 16]) line(column, -24, column, -1, blue ? '#436575' : '#874339', 1.4);
    paint('M-21-20L0-42l21 22 3-4L0-48l-24 24Z','#423e40');
    paint('M-23-23Q-27-25-23-29L-5-47Q0-53 5-47L23-29Q27-22 21-23L0-43L-21-23Z','#bdd2df');
    paint('M-24-25Q-26-26-22-31L-5-48Q0-53 5-48L23-30Q27-26 23-25L17-30Q14-29 12-35L7-39Q2-40 1-44Q0-45-2-43L-8-37Q-8-34-12-34L-18-27Q-20-25-21-27Z','#fffefa');
    paint('M-20-19Q0-14 20-19',null,'#2c5543',2.5);
    for (let index = -4; index <= 4; index++) {
      const level = -16.6 - index * index * .17;
      oval(index * 4.45, level, .86, .86, index % 2 ? '#ad342b' : '#c8a568');
      light(index * 4.45, level, .76, lit * .92);
    }
    const cross = blue ? '#354f5f' : '#68382f';
    for (const [column, level, radius] of [[-10.5,-10,3.4],[10.5,-10,3.4],[0,-27,4.15]]) {
      brush.save();
      brush.translate(column, level);
      brush.fillStyle = '#e1c9a0';
      brush.fillRect(-radius-1, -5.2, radius * 2 + 2, 10.4);
      brush.fillStyle = '#364e61';
      brush.fillRect(-radius, -4.4, radius * 2, 8.8);
      if (lit > 0) {
        halo(0, .3, 15, '#ff9a1e', lit);
        brush.globalAlpha = lit;
        brush.fillStyle = tint(0, -4, 0, 5, '#ffab34', '#fff7a3', '#ffe38a');
        brush.fillRect(-radius, -4.4, radius * 2, 8.8);
        brush.globalAlpha = 1;
      }
      line(0, -5, 0, 5, cross, .85);
      line(-radius, -.9, radius, -.9, cross, .85);
      line(-radius-1, 5, radius+1, 5, '#f3fafc', 1.6);
      brush.restore();
    }
    paint('M-4 0v-10a4 4 0 0 1 8 0V0Z',blue ? '#9c392b':'#205448','#e0bf92',.8);
    oval(2,-5,.66,.66,'#f9c367');
    oval(0,-10,2.15,2.15,'#103f2e');
    oval(0,-10,1.15,1.15,'#647562');
    oval(0,-12,1,1,'#e24526');
    halo(0, -6, 31, '#ffbd50', .19 * lit);
    brush.restore();
  }

  function village(time: number, tip: number) {
    brush.drawImage(horizonLayer, 0, -skyHeight, width, canvas.height / density);
    const scale = .84;
    const fade = 1 - ease((time - 9.12) / .86);
    for (const [position, height, blue] of [[.117, 1, false],[.438, .73, true],[.663, .88, true]] as const) {
      const left = width * position;
      const lit = ease((tip - left + 8) / 27) * fade;
      chalet(left, scale * height, lit, time, blue, position === .663);
    }
    for (const [position, height] of [[.195, 59], [.368, 39], [.713, 46], [.972, 32]]) {
      const left = position * width;
      fir(left, -6, height * scale, .94, ease((tip - left + 8) / 30) * fade);
    }
    if (width > 760) {
      for (const [position, height] of [[.08, 31], [.305, 51], [.59, 46], [.79, 38], [.938, 47]]) {
        const left = position * width;
        fir(left, -6, height, .78, ease((tip - left + 6) / 35) * fade);
      }
    }
    christmasTree(time);
    brush.beginPath();
    brush.moveTo(0, 0);
    for (let left = 0; left <= width + 2; left += 2) {
      brush.lineTo(left, -8 - 2 * Math.cos(left * .056) - 1.2 * Math.sin(left * .097));
    }
    brush.lineTo(width, 0);
    brush.fillStyle = tint(0,-10,0,0,'#fcffff','#eaf2f5','#d6e4ea');
    brush.fill();
    brush.save();
    brush.scale(1, .16);
    for (const position of [.117, .438, .663]) {
      const left = width * position;
      halo(left, -38, 27 * scale, '#ffc260', .56 * ease((tip - left) / 30) * fade);
    }
    brush.restore();
    line(0, .55, width, .55, '#758789', 1.15);
    line(0, 1.7, width, 1.7, '#b8c7c5', .85);
  }

  function christmasTree(time: number) {
    const since = time - landing;
    const fade = 1 - ease((time - 9.5) / .5);
    brush.save();
    brush.translate(treeBase, 0);
    brush.scale(treeScale, treeScale);
    halo(0, -38, 55, '#ffd169', ease(since * 2) * fade * .68);
    line(0, -4, 0, -62, '#815031', 5.3);
    for (let tier = 0; tier < 5; tier++) {
      brush.save();
      const foot = -13 - tier * 11.15;
      const reach = 35 - tier * 6.25;
      brush.translate(0, foot);
      brush.scale(reach / 32, 1 - tier * .11);
      paint('M0-34C-5-24-16-14-26-10l4 .3Q-26-5-33-3l6 1-2 2 11-2-2 2Q-13-2-9-1L-11 1L-2 0l2 2 7-3 1 2 7-3-2 2 13-1-2-2 9 1Q29-7 24-10l4 1Q10-24 0-34Z', '#103e36');
      paint('M0-34Q-10-16-28-10l4 1-7 5 9-3-2 3 10-3-4 4 10-3-1 3 7-3 3 3 5-5 1 3 9-3-3 4 10-3-1 2 9 1Q21-12 0-34Z',
        ['#155342','#19654e','#23745a','#267a59','#338566'][tier]);
      paint('M0-36Q-6-25-24-14L-21-14Q-25-10-30-9Q-26-6-21-8Q-18-10-14-9Q-8-6-4-9L0-8Q6-5 10-10Q15-7 20-9L23-9Q28-7 30-9Q21-16 18-20L20-18Q8-24 0-36Z','#bad6d2');
      paint('M0-36Q-5-27-23-14L-19-15Q-21-12-28-10Q-22-11-16-14Q-13-9-7-11L-4-13Q0-9 6-11L9-14Q15-9 19-13L27-11Q14-19 0-36Z','#f5fcfa');
      brush.restore();
      const amount = ease((since - (4 - tier) * .095) / .23) * fade;
      const count = 10 - tier * 2;
      const edge = reach * .83;
      brush.beginPath();
      brush.moveTo(-edge, foot - 6);
      brush.quadraticCurveTo(0, foot + 2, edge, foot - 5);
      brush.strokeStyle = '#b38843';
      brush.lineWidth = .72;
      brush.stroke();
      for (let bead = 0; bead <= count; bead++) {
        const part = bead / count;
        const left = (part * 2 - 1) * edge;
        const top = foot - 6 + part * (16 - 15 * part);
        if (tier < 3 && bead === 2 + tier) {
          brush.save();
          brush.translate(left, top + 1.4);
          brush.rotate((tier % 2 ? -1 : 1) * ease(since / 1.78) * Math.PI);
          for (let tooth = 0; tooth < 8; tooth++) {
            line(2.3, 0, 3.1, 0, '#ffca5a', 1.26);
            brush.rotate(tau / 8);
          }
          oval(0, 0, 2.65, 2.65, '#ffd578');
          oval(0, 0, 1.48, 1.48, '#8c4b21');
          light(0, 0, .98, amount);
          brush.restore();
        } else if ((bead + tier) % 3 === 0) {
          line(left, top, left, top + 2, '#f2d278', .65);
          oval(left, top + 2.8, 2.3, 2.4, '#ad1722');
          oval(left - .2, top + 2.5, 1.97, 1.95, '#e73525');
          oval(left - .86, top + 1.85, .68, .69, '#ffb079');
        } else {
          oval(left, top, 1.23, 1.23, '#d9ac60');
          light(left, top, 1.36 + Math.sin(time * tau + bead * tier) * .17, amount);
        }
      }
    }
    if (since > 0) {
      for (let index = 0; index < 9; index++) {
        const size = Math.max(0, Math.sin(since * 4 + index * 2.7)) * ease(since * 3) * fade;
        if (size > .01) {
          const height = noise(index) * 51;
          sparkle((noise(index + 9) - .5) * (57 - height * .7), -16 - height, 3.2 * size, '#fffdc4');
        }
      }
    }
    brush.restore();
  }

  function starPath(portion: number) {
    const start = width * .59;
    const startLevel = -driftHeight(start) - 5;
    const level = -83 * treeScale;
    const rest = 1 - portion;
    return [
      start + (treeBase - start) * (1 - rest ** 2.15),
      rest ** 3 * startLevel - 3 * portion * rest * horizon * 1.05 + level * portion ** 3
    ];
  }

  function shootingStar(time: number) {
    if (time < launch - .36) return;
    const progress = (time - launch) / (landing - launch);
    const fade = 1 - ease((time - 9.5) / .5);
    const [left, top] = starPath(clamp(progress));
    if (progress < 0) {
      const tip = distance(time) - margin + tipOffset;
      halo(tip, -14, 21, '#ffc31e', ease(1 + (time - launch) / .36));
      return;
    }
    if (progress < 1.29) {
      for (let index = 1; index <= 46; index++) {
        const age = index / 46;
        const portion = progress - age * .29;
        if (portion < 0 || portion > 1) continue;
        const [trail, level] = starPath(portion);
        const drift = age * 13 * treeScale;
        const size = (1 - age) * treeScale;
        brush.globalAlpha = 1 - age;
        oval(trail, level, 2 * size, 2 * size, '#ffe99f');
        oval(trail, level, .8 * size, .8 * size, '#fffce4');
        const side = trail + drift * (noise(index + 8) - .5);
        const rise = level + drift * (noise(index) * 1.6 - .5);
        if (index % 5 === 0) sparkle(side, rise, size * 3.1, '#fff1a7');
        else oval(side, rise, .97 * size, .97 * size, '#eb9f11');
      }
    }
    brush.globalAlpha = fade;
    const burst = ease((time - landing) / .62);
    const flash = Math.sin(burst * Math.PI);
    const size = (1 + flash * .25 + .04 * Math.sin(time * tau)) * treeScale * ease(progress * 10);
    const space = 72 + top;
    halo(left, top, Math.min(space, 25 * treeScale * (1 + flash * .46)), '#ffbd29', .88);
    halo(left, top, Math.min(space, 13 * treeScale), '#fff8a2');
    if (flash > 0) {
      for (let index = 0; index < 12; index++) {
        const angle = tau * index / 12;
        const reach = (7 + (16 + noise(index) * 9) * burst) * treeScale;
        const point = left + Math.cos(angle) * reach;
        const level = top + Math.sin(angle) * reach;
        halo(point, level, 4 * treeScale, '#ffd052', flash);
        sparkle(point, level, (1 + noise(index) * 2.7) * flash * treeScale, '#fffcd0');
      }
    }
    brush.save();
    brush.translate(left, top);
    brush.rotate(-tau * (1 - ease(progress)));
    brush.scale(size, size);
    paint('M0-9.6L2.8-3.2 9.5-2.6 4.3 2 5.8 8.6 0 5.1-5.8 8.6-4.3 2-9.5-2.6-2.8-3.2Z','#ffdb49','#c17913',1.1);
    paint('M0 0V-9.5L-2.8-3.2ZM0 0L9.4-2.6 2.8-3.2ZM0 0L-9.4-2.6-4.3 2ZM0 0L-5.8 8.6 0 5.1ZM0 0L5.8 8.6 4.3 2Z','#fffaac');
    sparkle(-.9, -.8, 3.1, '#fffdf0');
    brush.restore();
    brush.globalAlpha = 1;
  }

  function flakes(time: number, inFront: boolean) {
    const height = horizon;
    for (let index = inFront ? 1 : 0; index < width * height / 226; index += inFront ? 5 : 1) {
      if (!inFront && index % 5 === 1) continue;
      const depth = noise(index + 800);
      const fall = mod(noise(index + 90) + time * (.2 + Math.floor(depth * 3) / 10), 1);
      const left = mod(noise(index) * (width + 16) - fall * (9 + 16 * depth) + 4 * Math.sin(fall * 5 + index), width + 16) - 8;
      const top = (fall - 1) * height;
      const radius = .42 + .82 * depth;
      brush.globalAlpha = ease(fall * 5) * ease((1 - fall) * 12) * (.46 + depth * .51);
      if (index % 19 === 0) {
        brush.save();
        brush.translate(left, top);
        brush.rotate(fall * 2 + index);
        for (let arm = 0; arm < 6; arm++) {
          line(0, 0, 0, 3.4, '#fffefa', .6);
          line(0, 1.8, .95, 2.68, '#fffefa', .48);
          line(0, 1.8, -.95, 2.68, '#fffefa', .48);
          brush.rotate(tau / 6);
        }
        brush.restore();
      } else {
        oval(left, top, radius, radius, fall > .29 ? '#fcffff' : '#a7bdcb');
        if (depth > .53 && fall < .29) oval(left - .12, top - .15, radius * .71, radius * .71, '#faffff');
      }
    }
    brush.globalAlpha = 1;
  }

  function clockwork(travel: number) {
    brush.save();
    brush.translate(-58.3, -30.7);
    oval(0, 0, 8.6, 8.6, '#294857');
    oval(0, 0, 7.9, 7.9, '#be8b4b');
    oval(0, 0, 7.1, 7.1, '#1a3943');
    brush.rotate(travel / 39);
    for (let tooth = 0; tooth < 10; tooth++) {
      line(5.9, 0, 6.7, 0, '#e2b777', .9);
      brush.rotate(tau / 10);
    }
    const gold = tint(0, -3, 0, 3, '#bc6a1f','#fff19a','#e9a03e');
    const key = 'M0 0C-7-9.1-12 7.5-2.3 2.4L0 0C7 9.1 12-7.5 2.3-2.4Z';
    brush.save();
    brush.translate(.36, .65);
    paint(key, null, '#54301e', 3.3);
    brush.restore();
    paint(key, null, gold, 2.53);
    oval(0, 0, 2.7, 2.7, '#d58432');
    oval(0, 0, 1.8, 1.8, '#ffe797');
    line(-1,0,1,0,'#925325',.63);
    brush.restore();

    const swing = Math.sin(travel / 18);
    brush.save();
    brush.translate(33, -52);
    brush.rotate(.29 * swing);
    oval(-.7 * swing, 9, 1.48, 1.56, '#b56224');
    paint('M-5.1 7.7Q-3.4 6.9-3.4 3.6C-3.4-.9 3.4-.9 3.4 3.6Q3.4 6.8 5.1 7.7L5.1 8.3H-5.1Z',
      tint(-4, 0, 4, 0, '#ae5a18','#fff5af','#ebb041','#9e4c0b'), '#7b421b',.56);
    line(-4.7, 7.5, 4.7, 7.5, '#ffdc6b', .81);
    oval(-1.8,3.8,.55,1.4,'#fff8cb');
    brush.restore();

    brush.save();
    brush.translate(-39.6, -29.1 + swing * .87);
    brush.rotate(.14 * swing);
    paint('M-1-2Q-6-5-6-11M-4.3-5.4Q-9-7-8.6-9.3M-5.5-8Q-3.8-8.6-4-10.7M1-2Q5-5 5-11M4-6Q8-7 7.3-10M4.5-8Q2-9 2.8-10',null,'#60361c',1.42);
    paint('M-3-3Q-6-7-9-5Q-8-1-4-1M4-3Q6-7 9-5Q8-1 4-1', '#c07c41','#744028',.7);
    paint('M-5-2C-4-7 3-7 5-3Q6 1 5 3L4 5H-4Q-6 3-5-2Z',
      tint(-4,-4,4,5,'#e6ad59','#c47b37','#9d5026'),'#6d3a25',.66);
    oval(2.1, 2.3, 4.6, 3.0, '#ffe1a5');
    for (const eye of [-1.6, 3.2]) {
      oval(eye, -1.26, .96, 1.23,'#201c17');
      oval(eye - .29, -1.73, .34, .36,'#ffffff');
    }
    oval(4.6, 1.55, 2.12, 1.87, '#ac1a19');
    oval(4.74, 1.3, 1.84, 1.58, '#fa341d');
    oval(4.2, .83, .56, .48, '#ffd1a6');
    paint('M-5.2 4.3Q0 6 5.2 4.3L5 6.2Q0 7-5 6.3Z','#bb2020');
    brush.restore();
    line(-46.5,-22.5,-32.7,-22.5,'#f8cf8c',1.08);
  }

  function wheel(center: number, radius: number, travel: number) {
    brush.save();
    brush.translate(center, -radius);
    brush.rotate(travel / radius);
    oval(0, 0, radius, radius, '#263132');
    oval(0, 0, radius - .88, radius - .88, tint(-7,0,7,0,'#af6d2c','#fff1a8','#bb7431'));
    oval(0, 0, radius - 1.95, radius - 1.95, '#213739');
    for (let spoke = 0; spoke < 4; spoke++) {
      line(1.7 - radius, 0, radius - 1.7, 0, '#c79453', 1.18);
      brush.rotate(tau / 8);
    }
    oval(0, 0, 2.6, 2.6, '#b58650');
    oval(0, 0, 1.65, 1.65, '#f2cf84');
    brush.restore();
  }

  function engine(center: number, time: number, travel: number) {
    brush.save();
    brush.translate(center, 0);
    oval(3, 1, 80, 2.1, '#43525623');
    for (let puff = 0; puff < 6; puff++) {
      const age = mod(time * .7 + puff / 6, 1);
      const size = 2.4 + age * 4;
      const left = 51 - 76 * age * age - 4 * Math.sin(age * 8);
      const top = -62 - 9 * (1 - (1 - age) ** 2);
      brush.globalAlpha = .61 * (1 - age);
      brush.beginPath();
      brush.arc(left, top, size, 0, tau);
      brush.arc(left - size, top + .15 * size, size * .71, 0, tau);
      brush.arc(left + size * .92, top + .18 * size, size * .65, 0, tau);
      brush.fillStyle = tint(left, top - size, left, top + size, '#ffffff','#f9ffff','#a3bac7');
      brush.fill();
      if (puff % 3 === 0 && age > .17) sparkle(left + 1, top, 3, '#e79930');
    }
    brush.globalAlpha = 1;
    paint('M67-35L135-55V-7L67-28Z',tint(67,0,135,0,'#fff7aaa0','#ffce6530','#fff6ac00'));
    halo(69,-31,21,'#ffb32c',.7);
    halo(69,-31,9,'#ffed96');
    brush.drawImage(locomotive, -78, -66, 174, 68);
    halo(8,-36,14,'#ffbd43',.31 + .13 * Math.cos(time * Math.PI));
    for (const bulb of [-65,-54,-44,-33]) light(bulb,-38.2,.86,.9);
    light(68.8,-31.5,1.88,.85);
    clockwork(travel);
    for (const [position, radius] of wheels) wheel(position, radius, travel);
    const offset = Math.cos(travel / 9) * 3.7;
    const level = -9 + Math.sin(travel / 9) * 3.7;
    line(50 + offset, level, 61 + offset, -11, '#8b5026', 2.6);
    line(50 + offset, level, 61 + offset, -11, '#e5b478', 1.48);
    line(3 + offset, level + .6, 50 + offset, level + .6, '#543b28', 2.5);
    line(3 + offset, level, 50 + offset, level, '#e1b678', 2.2);
    for (const position of [3, 25, 50]) {
      oval(position + offset, level, 1.8, 1.8, '#efd095');
      oval(position + offset, level, .8, .8, '#76583c');
    }
    brush.restore();
  }

  function driftHeight(position: number) {
    return 10 + 2.2 * Math.sin(position * .08) + 1.2 * Math.sin(position * .19) + .8 * Math.sin(position * .44) + .4 * Math.sin(position * .93);
  }
  const horizonLayer = document.createElement('canvas');
  let drifts: {position: number; lastPass: number; edge: number; height: number; cover: number}[];

  function snowpack(tip: number, time: number) {
    for (const drift of drifts) {
      const age = time - drift.lastPass + (tip < drift.position ? cycle : 0);
      drift.cover = ease((age - .22) / 3.8);
    }
    const ice = brush.createLinearGradient(0, -10, 0, 2.25);
    ice.addColorStop(0, '#f9feff');
    ice.addColorStop(.65, '#d7e9f1');
    ice.addColorStop(1, '#b4cedc');
    for (const [layer, color] of [[1.06, '#c0d6df'], [1, '#ffffff'], [.7, ice]] as const) {
      brush.beginPath();
      brush.moveTo(0, 2.25);
      for (const drift of drifts) {
        const edge = layer < 1 ? drift.edge : 0;
        brush.lineTo(drift.position, 2.25 - drift.cover * (drift.height * layer + edge));
      }
      brush.lineTo(width, 2.25);
      brush.fillStyle = color;
      brush.fill();
    }
    return driftHeight(tip);
  }

  function spray(tip: number, time: number, depth: number) {
    if (tip < 0 || tip > width + 12 || depth < .2) return;
    const power = Math.min(1.4, depth / 10);
    brush.save();
    brush.translate(tip, 0);
    brush.save();
    brush.scale(Math.sqrt(power), power);
    brush.beginPath();
    brush.moveTo(-1, 0);
    brush.quadraticCurveTo(-10, -6, -11, -15);
    brush.quadraticCurveTo(-5, -11, -2, -17);
    brush.quadraticCurveTo(1, -20, 2, -16);
    brush.bezierCurveTo(5, -12, 7, -9, 13, -9);
    brush.lineTo(1, 1);
    brush.closePath();
    brush.fillStyle = '#c1dbe9';
    brush.fill();
    for (let index = 0; index < 18; index++) {
      const phase = mod(index / 18 + time * 2.5, 1);
      const radius = 1.5 + Math.sin(phase * Math.PI) * (1 + noise(index) * 2.2);
      const left = -3 - 4 * Math.sin(phase * Math.PI) + phase * (4 + noise(index + 39) * 4);
      const top = -3 - phase * (12 + noise(index) * 4);
      oval(left, top, radius * 1.3, radius, index % 5 ? '#fcffff' : '#e2f2fa');
    }
    brush.restore();
    for (let index = 0; index < 64; index++) {
      const age = mod(noise(index + 21) + time * (2 + (index % 6) / 10), 1);
      const left = -5 + age * (3 + noise(index + 150) * 39);
      const lift = (6 + 16 * noise(index + 301)) * power;
      const top = -depth - 4 * age * (1 - age) * lift + age * age * (depth + 5);
      const radius = (.48 + 1.3 * noise(index)) * (1 - age * .66) * Math.min(1, power);
      brush.globalAlpha = clamp((1 - age) * 3) * clamp(power * 2);
      oval(left, top, radius * 1.1, radius, '#96b5c4');
      if (index % 3) oval(left - .12, top - .24, radius * .85, radius * .85, '#fff');
    }
    brush.restore();
  }

  function draw(elapsed: number, sendingStar = false) {
    brush.setTransform(density, 0, 0, density, 0, 0);
    brush.clearRect(0, 0, width, skyHeight + 20);
    brush.translate(0, skyHeight);
    brush.lineCap = 'round';
    brush.lineJoin = 'round';
    const time = elapsed % cycle;
    const travel = distance(time);
    const center = travel - margin;
    const tip = center + tipOffset;
    village(time, tip);
    flakes(time, false);
    const depth = snowpack(tip, time);
    if (tip > -60 && center < width + 80) engine(center, time, travel);
    spray(tip, time, depth);
    flakes(time, true);
    if (!sendingStar) shootingStar(time);
    return center * scale;
  }

  function resize(pixels: number) {
    scale = pixels < 600 ? .66 : .82;
    width = pixels / scale;
    skyHeight = 80 / scale;
    treeBase = width * .87;
    const height = 92;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(pixels * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = '100%';
    canvas.style.height = height + 'px';
    density = canvas.width / width;
    brush.setTransform(density, 0, 0, density, 0, skyHeight * density);
    valley();
    horizonLayer.width = canvas.width;
    horizonLayer.height = canvas.height;
    horizonLayer.getContext('2d')!.drawImage(canvas, 0, 0);
    let lastPass = 1;
    drifts = Array.from({length:Math.ceil(width) + 1}, (_, position) => {
      while (distance(lastPass) - margin - 73 < position) lastPass += .001;
      return {
        position, lastPass, cover: 0,
        edge: .95 * Math.sin(position * .17) + .55 * Math.cos(position * .5),
        height: driftHeight(position) + 2.25
      };
    });
    return margin * scale;
  }

  // Coordinates in the existing train canvas, including when the engine is offstage.
  function starAnchor(elapsed: number) {
    const x = distance(elapsed % cycle) - margin + 69;
    if (x < 0 || x > width) return {x: treeBase * scale, y: (skyHeight - 83 * treeScale) * scale};
    return {x: x * scale, y: (skyHeight - 31) * scale};
  }

  return {resize, draw, starAnchor};
}
