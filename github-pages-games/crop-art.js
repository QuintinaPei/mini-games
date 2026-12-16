'use strict';

function drawCrop(canvas, kind, phase = 'ripe') {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / 86, 0, 0, canvas.height / 88, 0, 0);
  ctx.clearRect(0, 0, 86, 88);
  ctx.lineWidth = 1;
  ctx.lineJoin = 'round';
  if (phase === 'resting') return;

  function shape(color, trace, outline) {
    ctx.beginPath();
    trace();
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
  }

  function oval(x, y, width, height, angle, color, outline) {
    shape(color, () => ctx.ellipse(x, y, width, height, angle, 0, Math.PI * 2), outline);
  }

  function gradient(from, to, bottom = 76) {
    const paint = ctx.createLinearGradient(21, 22, 60, bottom);
    paint.addColorStop(0, from);
    paint.addColorStop(1, to);
    return paint;
  }

  function leaf(x, y, tipX, tipY, color, width = 11) {
    const bend = tipX < x ? -width : width;
    shape(color, () => {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(tipX + bend, (y + tipY) / 2, tipX, tipY);
      ctx.quadraticCurveTo(x - bend / 2, tipY + 3, x, y);
    }, '#47683c');
    ctx.beginPath();
    ctx.moveTo(x + (tipX - x) * 0.14, y + (tipY - y) * 0.14);
    ctx.quadraticCurveTo(x + (tipX - x) * 0.65, y + (tipY - y) * 0.45, tipX, tipY + 3);
    ctx.strokeStyle = '#e4e6b47d';
    ctx.stroke();
  }

  if (phase === 'growing') {
    leaf(44, 72, 23, 46, gradient('#b8bc72', '#587946'), 10);
    leaf(44, 73, 55, 35, gradient('#c0c679', '#638348'), 10);
    leaf(44, 73, 65, 52, gradient('#9ba85f', '#62854d'), 10);
    return;
  }

  if (kind === 'corn' || kind === 'purple') {
    const purple = kind === 'purple';
    ctx.save();
    ctx.translate(44, 44);
    ctx.rotate(-0.24);
    oval(0, 0, 16, 29, 0, purple ? '#815189' : '#d89d34', purple ? '#633c6a' : '#a7702a');
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 28, 0, 0, Math.PI * 2);
    ctx.clip();
    for (let row = -4; row <= 4; row++) {
      for (let column = -2; column <= 2; column++) {
        oval(column * 6.3 + (row % 2 ? 2 : 0), row * 6.5, 2.8, 2.9, 0,
          purple ? (column < 1 ? '#d7a8d7' : '#ae77ae') : (column < 1 ? '#ffdf80' : '#f6bf4c'));
      }
    }
    ctx.restore();
    leaf(45, 75, 19, 49, gradient('#90a557', '#46653c'));
    leaf(45, 75, 69, 37, gradient('#b0bc6a', '#55783e'));
    return;
  }

  if (kind === 'radish') {
    leaf(46, 37, 32, 13, gradient('#a3b85c', '#56763f'), 9);
    leaf(46, 37, 55, 10, gradient('#9ab75a', '#547638'), 9);
    leaf(46, 37, 69, 24, gradient('#bbca6f', '#6e8b46'), 8);
    shape(gradient('#fcf5dc', '#d8cd9f'), () => {
      ctx.moveTo(41, 34);
      ctx.bezierCurveTo(66, 27, 65, 52, 51, 65);
      ctx.quadraticCurveTo(41, 74, 28, 78);
      ctx.quadraticCurveTo(34, 70, 34, 59);
      ctx.quadraticCurveTo(24, 39, 41, 34);
    }, '#9b976c');
    oval(44, 42, 8, 4, -0.3, '#fff9e6');
    oval(35, 57, 4, 1, 0.15, '#b3ad83');
    return;
  }

  if (kind === 'sweetpotato') {
    leaf(55, 41, 73, 19, '#76954d', 9);
    shape(gradient('#bb7078', '#85415e'), () => {
      ctx.moveTo(15, 69);
      ctx.bezierCurveTo(24, 54, 23, 37, 45, 32);
      ctx.bezierCurveTo(64, 27, 68, 38, 73, 34);
      ctx.bezierCurveTo(68, 45, 72, 65, 49, 70);
      ctx.bezierCurveTo(34, 72, 22, 63, 15, 69);
    }, '#78394d');
    for (const [x, y] of [[32, 52], [47, 39], [56, 58], [40, 63]]) oval(x, y, 3, 1.2, -0.3, '#71374f');
    oval(41, 43, 10, 3, -0.45, '#d39294');
    return;
  }

  if (kind === 'cabbage') {
    oval(43, 52, 25, 25, 0, gradient('#9bb853', '#557b3e'), '#4b6a3c');
    oval(39, 45, 17, 18, -0.25, gradient('#c6cc75', '#81a24f'), '#728c47');
    oval(51, 48, 14, 18, 0.42, gradient('#d9d98a', '#94af56'), '#81984f');
    leaf(46, 76, 17, 47, gradient('#8ba951', '#4b743e'), 15);
    leaf(44, 76, 69, 42, gradient('#b8c863', '#668b42'), 15);
    return;
  }

  if (kind === 'potato') {
    oval(34, 54, 21, 15, -0.42, gradient('#e2ad63', '#ae7948'), '#94663a');
    oval(56, 65, 17, 12, 0.35, gradient('#f0c883', '#bb8c51'), '#986b3f');
    for (const [x, y] of [[22, 53], [38, 47], [34, 61], [51, 63], [62, 59], [61, 71]]) {
      oval(x, y, 2.1, 1.2, -0.25, '#9b6b46');
    }
    oval(30, 49, 7, 2, -0.33, '#ecc48b');
    return;
  }

  if (kind === 'tomato') {
    oval(37, 52, 23, 20, 0, gradient('#f48e60', '#b94a37'), '#a74834');
    oval(59, 64, 16, 14, 0, gradient('#f68c59', '#bd4c38'), '#a24933');
    oval(29, 44, 8, 3, -0.4, '#ffb081');
    oval(53, 59, 5, 2.3, -0.3, '#f7ab81');
    for (const [x, y] of [[36, 34], [58, 52]]) {
      shape('#638742', () => {
        ctx.moveTo(x, y - 6);
        ctx.lineTo(x + 4, y - 1);
        ctx.lineTo(x + 12, y + 1);
        ctx.lineTo(x + 4, y + 4);
        ctx.lineTo(x + 1, y + 8);
        ctx.lineTo(x - 4, y + 3);
        ctx.lineTo(x - 11, y + 4);
      }, '#496939');
    }
  }
}
