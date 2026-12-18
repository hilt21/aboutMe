// Station coordinates are CSS pixels relative to the rails. Only the snow and parcel move.
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function ease(x: number) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}
const noise = (n: number) => (Math.sin(n * 21.71) + 1) / 2;
const bell = (t: number, width: number) => Math.exp(-((t / width) ** 2));

export function snowStation(ctx: CanvasRenderingContext2D) {
  let x = 0, y = 0, half = 0, h = 0, unit = 1;
  let age = -1, warm = 0, cover = 1, still = false, opening = 0;
  const flight = .49;
  const ground = 3;

  function resize(px: number) {
    const small = px < 600;
    half = small ? 38 : 45;
    h = small ? 11 : 13;
    y = small ? -28 : -34;
    unit = small ? .86 : 1;
    x = Math.round(px / 2);
  }

  function update(sinceDrop: number, dt: number, reduced: boolean, hover: boolean, unwrap: number) {
    age = sinceDrop;
    still = reduced;
    opening = unwrap;
    const near = age >= flight && hover && !still;
    warm += (Number(near) - warm) * (1 - Math.exp(-dt * 10));
    cover = age < 1.1 ? 1 : 0;
  }

  function box(l: number, t: number, w: number, height: number, radius: number, ink: string | CanvasGradient) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.roundRect(l, t, w, height, radius);
    ctx.fill();
  }
  function oval(l: number, t: number, w: number, height: number, ink: string | CanvasGradient) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(l, t, w, height, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function enamel(top: string, bottom: string, a = -h, b = h) {
    const gradient = ctx.createLinearGradient(0, a, 0, b);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    return gradient;
  }
  function light(l: number, t: number, size: number) {
    const g = ctx.createRadialGradient(l,t,0,l,t,size);
    g.addColorStop(0,'#fffdd7');
    g.addColorStop(.26,'#ffdc6cba');
    g.addColorStop(1,'#ffae1900');
    oval(l,t,size,size,g);
  }

  function frame() {
    for (const side of [-1, 1]) {
      const post = side * (half - 10);
      box(post - 1.9, h - 1, 3.8, -y - h - 1, 1, '#243d35');
      box(post - .9, h, .9, -y - h - 3, 0, '#be9251');
      box(post - 3, h + 1, 6, 1.8, .8, '#a6773a');
      box(post - 3.5, -y - 5, 7, 2.6, 1, '#374e44');
    }
    box(-half, -h + 1, half * 2, h * 2 + .8, 4, '#26372f');
    box(-half, -h, half * 2, h * 2, 4, enamel('#ffde98', '#a5692c'));
    box(-half + 1, -h + 1, half * 2 - 2, h * 2 - 2, 3, enamel('#28594b', '#10362f'));
    box(-half + 3, -h + 3, half * 2 - 6, h * 2 - 6, 2, '#10372e');
    // Two boughs in the enamel recess, with brass berries that catch the light.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * unit, unit);
      ctx.strokeStyle = '#bc9653';
      ctx.lineWidth = .85;
      ctx.beginPath();
      ctx.moveTo(11, 4);
      ctx.quadraticCurveTo(26, 5, 38, -4);
      ctx.stroke();
      for (let i = 0; i < 5; ++i) {
        ctx.save();
        ctx.translate(15 + i * 4, 3.7 - .21 * i * i);
        for (const dir of [-1, 1]) {
          ctx.save();
          ctx.rotate(dir * .83 - .29);
          oval(3,0,3.6,1.22,dir < 0 ? '#488861' : '#297052');
          oval(3,-.35,2.35,.36,'#91a865');
          ctx.restore();
        }
        ctx.restore();
      }
      for (const [l,t] of [[18,1],[26,2],[34,-3]]) {
        light(l,t,3.4 + 1.2 * warm);
        oval(l,t,1.15,1.15,'#fff4b0');
      }
      oval(29,-1,1.65,1.65,'#d53620');
      oval(31,1,1.36,1.36,'#fd5331');
      oval(41,0,1.15,1.15,'#e7be6c');
      ctx.restore();
    }
  }

  // At train scale the entire knot is only a few pixels wide. Keep the
  // silhouette, rim and satin reflections separate from the printed details.
  const shapes = new Map<string, Path2D>();
  function paint(d: string, ink: string | CanvasGradient, edge?: string, weight = .45) {
    let shape = shapes.get(d);
    if (!shape) {
      shape = new Path2D(d);
      shapes.set(d, shape);
    }
    ctx.fillStyle = ink;
    ctx.fill(shape);
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = weight;
      ctx.stroke(shape);
    }
  }

  function foil(a: number, b: number) {
    const g = ctx.createLinearGradient(a,0,b,0);
    ['#bb641c','#ffdd79','#fff3ad','#f4ae34','#c57620'].forEach((c,i) => g.addColorStop(i / 4,c));
    return g;
  }

  function wrapping(lift: number) {
    // Three-quarter view, with the cut edges of the wrapping tucked under the lid.
    paint('M-12-14L5-13 12-15V-2L5 0-12-1Z','#6a1122','#641520',.75);
    const paper = ctx.createLinearGradient(-10,-13,-4,1);
    paper.addColorStop(0,'#ba0d21');
    paper.addColorStop(.35,'#f12d2b');
    paper.addColorStop(.7,'#d71429');
    paper.addColorStop(1,'#9e091c');
    paint('M-11.7-14L5-13V-.3L-11.7-1.3Z',paper);
    paint('M5-13L11.8-15V-2.2L5-.3Z',enamel('#730a20','#bf1323',-14,-2));
    paint('M-11.6-13L-10.8-12.5V-1.4L-11.6-1.5ZM4.2-13H5V-.4H4.2Z','#ff76616e');
    paint('M-12-2.2L5-1.2 12-3V-2.1L5-.2-12-1.3Z','#6b0c264c');
    for (const [l,v,r] of [[-9,-8,1.35],[-7,-4,.65],[1.9,-4.3,1.04],[10.7,-6,.6]]) {
      ctx.save();
      ctx.translate(l,v);
      ctx.scale(r,r);
      paint('M0-1.3Q.12-.18 1 0Q.12.18 0 1.3Q-.12.18-1 0Q-.12-.18 0-1.3','#ffdc8d');
      ctx.restore();
    }
    paint('M-5.9-13.8L-1.6-13.5V-.5L-5.9-.78Z',foil(-5.9,-1.6));
    paint('M7.5-14L9.8-14.6V-1.6L7.5-1Z',enamel('#b05a18','#f3ae36',-14,-2));
    paint('M-12-14L-5-16.3 12-15 5-13Z','#5c0e18','#f39751',.52);
    ctx.save();
    ctx.globalAlpha = 1 - clamp(lift / 3);
    paint('M-12-14L5-13 12-15V-12.9L5-10.7-12-11.9Z','#59092280');
    ctx.restore();
  }

  function bow(lift: number, sway: number, glint: number) {
    // Red lacquered rim, top plane and two crossing folds of ribbon.
    paint('M-13-17.9L-5-20.4 13-19 13-14.7 5-12.4-13-13.5Z','#ad1021','#721324',.65);
    paint('M-13-17.9L-5-20.4 13-19 5-16.65Z','#fb6242');
    paint('M-13-17.9L5-16.65V-12.5L-13-13.6Z',enamel('#ff4934','#c50923',-17.8,-12.6));
    paint('M5-16.65L13-19V-14.8L5-12.45Z','#931129');
    paint('M-6.1-17.45L1.8-19.9 6.4-19.5-1.45-17.1Z M-10-18.8L-7.6-19.65 10.3-18.2 7.5-17.36Z','#ffdc83');
    paint('M-6.1-17.45L-1.45-17.1V-12.76L-6.1-13.12Z',foil(-6.1,-1.45));
    paint('M7.5-17.36L10.3-18.2V-14L7.5-13.2Z','#d98a24');
    paint('M-13-18.1L5-16.9 13-19.2V-18.6L5-16.15-13-17.3Z','#ffdf9a');
    ctx.save();
    ctx.translate(-.9,-18.65);
    ctx.rotate(.055 + sway * .12);
    const silk = enamel('#fff4ac','#dd7c16',-7,1);
    // A split tail streams back over the left corner of the lid.
    ctx.save();
    ctx.rotate(sway * .36);
    paint('M0-.7C-5 0-10 1-13 6L-10 5-9 7C-8 2-4 2 0 1Z',silk,'#9c4418');
    paint('M0-.1Q-9 1-11 4Q-8 1.7 0 .65Z','#fff1a6');
    ctx.restore();
    for (const sign of [-1,1]) {
      ctx.save();
      ctx.scale(sign,1);
      if (sign === 1) ctx.rotate(-.13);
      paint('M0 0C2-4 6-8.6 9-6.1C13-1.8 6 .8 0 .9Z',silk,'#974418',.68);
      paint('M1.3-.2Q8-6.1 9-3.45C10-1 5-.35 1.3-.2Z','#9b4014');
      paint('M1.2.1Q5-1.6 9-2.6Q7.6-.1 1.2.1Z','#ed9227');
      paint('M.7-1.1C4-6 7-8.1 9.3-5.1Q6-6.8.7-1.1Z','#fff7c1');
      paint('M1 0Q9-.35 9.8-3.8Q10 .45 1 .75Z','#ffe690');
      ctx.restore();
    }
    oval(0,-.45,2.3,2.24,'#a85814');
    oval(-.16,-.84,2.08,1.91,foil(-2,2));
    oval(-.73,-1.8,.91,.56,'#fff9da');
    if (glint > .01) {
      ctx.save();
      ctx.translate(6.8,-7.2);
      ctx.scale(glint,glint);
      light(0,0,5);
      paint('M0-4Q.2-.2 3 0Q.2.2 0 4Q-.2.2-3 0Q-.2-.2 0-4','#ffffeb');
      ctx.restore();
    }
    // The small brass star is tethered to the bow, so it follows the lid.
    ctx.rotate(-.37 + sway + lift * .024);
    paint('M0 .5L.35 8.6H-.25L-.48.5Z','#ffd589');
    ctx.translate(0,9);
    ctx.rotate(.32);
    paint('M0-3.2L.95-1.04 3.3-.84 1.47.74 2 3 0 1.72-2 3-1.47.74-3.3-.84-.95-1.04Z',
      enamel('#fffbbe','#efa420',-2,2),'#96370b',.54);
    paint('M0-3L0 .15-2.95-.8-.98-1Z M0 .15L1.9 2.76 1.36.72Z','#ffffc8');
    ctx.restore();
  }

  // One parcel, pivoted at its base. It skids across the wagon, tips over
  // the trailing edge, then follows a short arc into the foreground snow.
  function parcel(center: number, scale: number) {
    const slide = clamp((age + .38) / .38) ** 1.65;
    const u = clamp(age / flight);
    const landed = Math.max(0, age - flight);
    const rebound = Math.max(0, Math.sin(landed * 21)) * 5 * Math.exp(-landed * 8);
    const foot = -42 * scale + (ground + 42 * scale) * u * u - rebound;
    const left = age < 0 ? center - (59 + 23 * slide) * scale : x - (4 + 3 * scale) * (1-u);
    const aboard = scale * .81;
    const size = aboard + (unit - aboard) * ease(u);
    const t = still ? 1.42 : landed % 4.6;
    const peek = bell(t - 1.42,.26) + .48 * bell(t - 1.86,.16);
    const open = opening;
    const lift = Math.max(peek * 4.7, warm * 7.4) * (1-open) + open * 13;
    const rock = .088 * Math.sin(21 * t) * bell(t - 1.06,.24);
    const tilt = -.19 * slide * (1-u) - .46 * Math.sin(Math.PI * u)
      + .20 * Math.sin(landed * 26) * Math.exp(-landed * 9);
    ctx.save();
    if (u > .2) {
      ctx.globalAlpha = ease((u - .2) / .8);
      // The drift spreads forward under the weight of the parcel.
      ctx.save();
      ctx.translate(x, ground);
      ctx.scale(unit, unit);
      ctx.beginPath();
      ctx.moveTo(-42,-2);
      ctx.bezierCurveTo(-28,-4,-18,-8,0,-6);
      ctx.bezierCurveTo(18,-8,31,-3,44,-2);
      ctx.bezierCurveTo(18,3,-16,4,-42,-2);
      ctx.fillStyle = enamel('#ffffff','#daebf4',-6,3);
      ctx.fill();
      oval(0,-.6,16,2.1,'#66859066');
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    if (age < 0) {
      // Contact shadow and a little snow in front of the load.
      ctx.globalAlpha = 1 - slide;
      oval(left,-42*scale,12.5*size,1.6*size,'#3b2f3f73');
      ctx.globalAlpha = 1;
    }
    ctx.translate(left, foot);
    ctx.rotate(tilt + rock);
    ctx.scale(size,size);
    wrapping(lift);
    ctx.translate(0,-13);
    if (lift > .01) {
      ctx.save();
      ctx.globalAlpha = Math.min(1,lift / 3);
      light(0,-3,15 + open * 14);
      paint('M-12-1L-5-3.3 12-2 5 0Z','#fff6ab');
      oval(-1,-1.7,7,1.05,'#fffefa');
      for (let i = 0; i < 6; ++i) {
        const u = (t * 1.32 + i * .176) % 1;
        const l = (noise(i + 3) - .5) * 31, top = -3 - u * (10 + open * 10);
        const r = Math.sin(u * Math.PI) * 1.23;
        if (r > 0) {
          oval(l,top,r * .43, r * 1.7,'#fff9be');
          oval(l,top,r * 1.15, r * .4,'#ffec85');
        }
      }
      ctx.restore();
    }
    ctx.translate(-open * 8, 13-lift);
    ctx.rotate(-.032 * lift);
    const sway = still ? 0 : age < 0 ? .11 * Math.sin(age * 8) + slide * .21
      : -tilt * .74 + .26 * Math.sin(landed * 17) * Math.exp(-landed * 4) - rock * 2;
    const glint = still ? 0 : bell(age + 2.55,.17) + bell(age + .85,.13) + bell(t - 1.27,.17);
    bow(lift,sway,glint);
    ctx.restore();
    if (age < 0) {
      ctx.save();
      ctx.globalAlpha = 1 - slide;
      ctx.translate(left,foot);
      ctx.scale(size,size);
      paint('M-14 .4Q-12-2-10-1.5Q-8-3-6-1Q-3-1-2 .25Q-7 1.1-14 .4Z','#fffeff');
      ctx.restore();
    }
    if (age < flight) return;
    // A brief spray on contact, then a soft ridge partly hiding the lower edge.
    for (let i=0; i<22 && landed<.61; i++) {
      const v = clamp((landed - .055 * noise(i)) / (.35 + .18 * noise(i+4)));
      const dx = (i%2 ? -1 : 1) * (7 + v * (7 + 14 * noise(i+2)));
      const dy = 4 * v * (1-v) * (3 + 9 * noise(i+3));
      const r = (1-v) * (1 + noise(i));
      if (r > .01) oval(x+dx,ground-1-dy,r,r*.88,i%4 ? '#ffffff' : '#c9dfec');
    }
    ctx.save();
    ctx.translate(x,ground);
    ctx.scale(unit,unit);
    ctx.globalAlpha = ease(landed/.14);
    ctx.beginPath();
    ctx.moveTo(-19,0);
    ctx.quadraticCurveTo(-12,-6,-8,-2.5);
    ctx.quadraticCurveTo(0,-.75,7,-2);
    ctx.quadraticCurveTo(13,-5,20,0);
    ctx.quadraticCurveTo(1,3,-19,0);
    ctx.fillStyle = enamel('#ffffff','#d5e6f0',-3,3);
    ctx.fill();
    ctx.restore();
  }

  function snow() {
    // The overhang parts along irregular seams. The upper lip stays on the frame.
    const falling = age >= 0 && age < 1.1;
    const cuts = [-1,-.69,-.39,-.08,.21,.59,1];
    const delays = [.025,.14,.22,.295,.36,.275];
    const level = cover;
    const edge = (u: number) => -h + 1 + .91 * Math.sin(u * 12) + .46 * Math.cos(u * 25);
    const drop = (u: number) => (h * (1.18 + .51 * Math.cos(3.7 * u)) + 1.45 * Math.cos(12 * u) + 1.15 * Math.sin(21 * u) + 1.4 * Math.sin(32 * u) - 1.5 * Math.exp(-15*u*u)) * level;
    for (const shade of [1,0]) {
      ctx.beginPath();
      for(let i=0;i<=50;i++) {
        const u=i/25-1;
        ctx.lineTo(u*(half+1),-h-1.4-.9*Math.sin(13*u)-noise(i*.27)-.75*level);
      }
      for(let i=50;i>=0;i--) {
        const u=i/25-1;
        ctx.lineTo(u*(half+1),edge(u)+shade*.94);
      }
      ctx.fillStyle = shade ? '#b7d6df' : '#fbffff';
      ctx.fill();
    }

    // Fresh snow fans out around the feet rather than passing through the ground.
    if (age >= 0) {
      for (const shade of [1,0]) {
        ctx.beginPath();
        ctx.moveTo(-half - 6,-y - 2);
        for (let i = 0; i <= 68; ++i) {
          const u = i/34 - 1;
          const bank = ease((age - .36 - delays[Math.min(5,Math.floor(i / 11.5))]) / .16);
          const drift = (3.9 + 1.26 * Math.sin(8*u) + .83 * Math.cos(19*u) + .48 * noise(i*.32)) * (1 - u**6);
          ctx.lineTo(u*(half + 6),-y - 2 - bank * drift);
        }
        ctx.lineTo(half+6,-y-2);
        ctx.quadraticCurveTo(0,-y + .5 + shade*1.6,-half-6,-y-2);
        ctx.fillStyle = shade ? '#c7dce6' : '#fafeff';
        ctx.fill();
      }
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(-half - 15,-h - 12,2 * half + 30, -y + h + 9);
    ctx.clip();
    for (let n = 0; n < cuts.length - 1 && cover > 0; n++) {
      const a = cuts[n], b = cuts[n+1], middle = (a+b)/2;
      const t = falling ? clamp((age - delays[n]) / .49) : 0;
      if (t >= 1) continue;
      ctx.save();
      const cx = middle * half;
      ctx.translate(cx + 6 * t * (middle + .55), 56 * t * t);
      ctx.scale(1, 1 - .56 * ease((t - .52)/.4));
      ctx.rotate((n % 2 ? -.33 : .29) * t);
      ctx.translate(-cx,0);
      const lip = (u: number) => edge(u) - 1 - level * (2 + 6 * Math.exp(-23*u*u));
      ctx.beginPath();
      for (let j = 0; j <= 16; j++) {
        const u = a + (b-a)*j/16;
        ctx.lineTo(u * half - .5,lip(u));
      }
      ctx.bezierCurveTo(b * half + 4,lip(b) + 3,b * half - 2,edge(b) + drop(b)*.38,b * half + 1.7,edge(b) + drop(b)*.62);
      ctx.quadraticCurveTo(b * half + 2,edge(b) + drop(b)*.9,b * half + .4,edge(b) + drop(b));
      for (let j = 16; j >= 0; j--) {
        const u = a + (b-a)*j/16;
        ctx.lineTo(u * half + .4,edge(u) + drop(u));
      }
      ctx.bezierCurveTo(a * half - 3,edge(a) + drop(a)*.72,a * half + 1.5,edge(a) + drop(a)*.46,a * half - .75,edge(a) + drop(a)*.3);
      ctx.quadraticCurveTo(a * half - 1.9,lip(a)+2,a * half - .5,lip(a));
      ctx.closePath();
      ctx.fillStyle = enamel('#fff','#cee3ed',-h,h);
      ctx.fill();
      if (t > 0) {
        for (let i=0; i<8; ++i) {
          const radius = (1.1 + noise(i + n)*1.45) * Math.sin(t * Math.PI);
          const sx = cx + (noise(i+4*n)-.5)*(half*(b-a)+12*t);
          oval(sx, -h + (i%2 ? -3 : 8) + noise(i+3)*5, radius,radius*.91,i%4 ? '#fff' : '#e7f3fa');
        }
      }
      ctx.restore();
    }
    if (falling) {
      for(let i=1;i<=56;i++){
        const u = (age - .22 - noise(i)*.46)/.41;
        if(u<0 || u>=1) continue;
        const l = (noise(i+4)-.5)*half*2 + 10*u;
        const top = 9 + u*u*19 - 4*u*(1-u)*(5+noise(i+1)*12);
        oval(l,top,(1-u)*1.75+.3,(1-u)*1.5+.28,i%3 ? '#ffffff' : '#c6deea');
      }
    }
    ctx.restore();

  }

  function draw() {
    ctx.save();
    ctx.translate(x,y);
    frame();
    // A tiny enamel star inset between the two sprigs.
    ctx.save();
    ctx.translate(0,-3);
    ctx.scale(unit,unit);
    ctx.beginPath();
    for(let i=0;i<10;i++) {
      const a = i * Math.PI/5 - Math.PI/2;
      const r = i%2 ? 2.8 : 6.4;
      ctx.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    ctx.closePath();
    ctx.fillStyle = enamel('#fffab6','#ee9c20',-6,5);
    ctx.fill();
    ctx.restore();
    snow();
    ctx.restore();
  }
  return {
    resize, update, draw, parcel,
    get warm() { return warm; },
    get inviting() { return age >= flight; },
    get star() { return {x, y:ground - 16 * unit}; },
  };
}
