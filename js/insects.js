// Dibujo y movimiento de los insectos.
// Cada insecto se dibuja mirando hacia la derecha, en unidades de su tamaño (1 = radio).

const TAU = Math.PI * 2;
const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Azules, amarillos y verdes claros: los gatos los distinguen mejor que el rojo.
const SPECIES = {
  ladybug: { speed: 90, turn: 1.6, pause: 0.35, colors: ['#ffd23f', '#3fa9ff', '#c6f432', '#ff9f1c'] },
  beetle: { speed: 75, turn: 1.2, pause: 0.45, colors: ['#22d3c5', '#6c8cff', '#a7e22e', '#b88cff'] },
  bee: { speed: 140, turn: 3, pause: 0.1, colors: ['#ffd23f', '#ffe66d', '#ffb703'] },
  fly: { speed: 210, turn: 7, pause: 0.3, colors: ['#8ecae6', '#b5c7d3', '#9be7c4'] },
  butterfly: { speed: 105, turn: 2.4, pause: 0.12, colors: ['#4cc9f0', '#ffd23f', '#c77dff', '#80ffdb'] },
  dragonfly: { speed: 250, turn: 2, pause: 0.6, colors: ['#48bfe3', '#72efdd', '#ffea00'] },
};

function ellipse(g, x, y, rx, ry, color, angle = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, angle, 0, TAU);
  g.fillStyle = color;
  g.fill();
}

function line(g, points, width, color) {
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke();
}

// Seis patas que se mueven en dos grupos alternados
function legs(g, step, color) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = 0.4 - i * 0.4;
      const swing = Math.sin(step + i * Math.PI + (side > 0 ? Math.PI : 0)) * 0.18;
      line(g, [x, side * 0.3, x + swing, side * 0.85, x + swing * 1.6 + (1 - i) * 0.22, side * 1.15], 0.11, color);
    }
  }
}

function antennae(g, x, step, color) {
  for (const side of [-1, 1]) {
    const tipY = side * (0.55 + Math.sin(step * 0.5) * 0.08);
    line(g, [x, side * 0.14, x + 0.3, side * 0.45, x + 0.55, tipY], 0.07, color);
    ellipse(g, x + 0.55, tipY, 0.08, 0.08, color);
  }
}

function eyes(g, x, y, r) {
  for (const side of [-1, 1]) {
    ellipse(g, x, side * y, r, r, '#fff');
    ellipse(g, x + r * 0.35, side * y, r * 0.55, r * 0.55, '#101018');
  }
}

const DARK = '#141019';
let EDGE = '#f4f7f5'; // color de patas y antenas; cambia según el fondo

const DRAW = {
  ladybug(g, color, step) {
    legs(g, step, EDGE);
    antennae(g, 0.85, step, EDGE);
    ellipse(g, 0.65, 0, 0.36, 0.42, DARK);
    ellipse(g, -0.1, 0, 0.8, 0.72, color);
    line(g, [0.65, 0, -0.9, 0], 0.07, DARK);
    for (const side of [-1, 1]) {
      ellipse(g, 0.25, side * 0.36, 0.15, 0.15, DARK);
      ellipse(g, -0.25, side * 0.45, 0.18, 0.18, DARK);
      ellipse(g, -0.6, side * 0.24, 0.12, 0.12, DARK);
    }
    eyes(g, 0.86, 0.19, 0.13);
  },

  beetle(g, color, step) {
    legs(g, step, EDGE);
    antennae(g, 0.9, step, EDGE);
    ellipse(g, 0.78, 0, 0.26, 0.3, DARK);
    ellipse(g, 0.42, 0, 0.36, 0.52, color);
    ellipse(g, -0.32, 0, 0.72, 0.6, color);
    line(g, [0.2, 0, -1.02, 0], 0.07, DARK);
    line(g, [0.2, -0.48, 0.2, 0.48], 0.07, DARK);
    ellipse(g, -0.3, -0.3, 0.42, 0.09, 'rgba(255,255,255,0.55)');
    eyes(g, 0.92, 0.18, 0.12);
  },

  bee(g, color, step) {
    legs(g, step, EDGE);
    antennae(g, 0.8, step, EDGE);
    ellipse(g, -0.35, 0, 0.68, 0.5, color);
    for (const x of [-0.6, -0.25]) ellipse(g, x, 0, 0.11, 0.47, DARK);
    line(g, [-1, 0, -1.22, 0], 0.09, EDGE);
    ellipse(g, 0.3, 0, 0.34, 0.36, DARK);
    ellipse(g, 0.72, 0, 0.3, 0.34, color);
    const flap = 0.75 + Math.sin(step * 3) * 0.25;
    for (const side of [-1, 1]) {
      ellipse(g, 0, side * 0.7 * flap, 0.36, 0.62 * flap, 'rgba(220,240,255,0.65)', side * 0.4);
    }
    eyes(g, 0.82, 0.18, 0.13);
  },

  fly(g, color, step) {
    legs(g, step, EDGE);
    ellipse(g, -0.42, 0, 0.55, 0.42, color);
    ellipse(g, 0.2, 0, 0.38, 0.38, '#5b6b7a');
    const flap = Math.sin(step * 4) * 0.25;
    for (const side of [-1, 1]) {
      ellipse(g, -0.3, side * 0.62, 0.72, 0.27, 'rgba(235,245,255,0.6)', -side * (0.55 + flap));
    }
    ellipse(g, 0.62, 0, 0.28, 0.32, '#33414f');
    for (const side of [-1, 1]) ellipse(g, 0.72, side * 0.23, 0.2, 0.2, '#ff8fab');
  },

  butterfly(g, color, step) {
    const open = 0.55 + Math.abs(Math.sin(step * 0.9)) * 0.45;
    for (const side of [-1, 1]) {
      ellipse(g, 0.3, side * 0.78 * open, 0.55, 0.82 * open, color, side * 0.45);
      ellipse(g, -0.5, side * 0.6 * open, 0.48, 0.62 * open, color, -side * 0.55);
      ellipse(g, 0.4, side * 0.95 * open, 0.2, 0.25 * open, 'rgba(255,255,255,0.8)');
      ellipse(g, -0.58, side * 0.7 * open, 0.15, 0.18 * open, DARK);
    }
    ellipse(g, -0.15, 0, 0.75, 0.14, DARK);
    ellipse(g, 0.65, 0, 0.19, 0.19, DARK);
    antennae(g, 0.72, step, EDGE);
    eyes(g, 0.72, 0.12, 0.09);
  },

  dragonfly(g, color, step) {
    const flap = Math.sin(step * 2.5) * 0.12;
    for (const side of [-1, 1]) {
      ellipse(g, 0.3, side * 0.78, 0.18, 0.8, 'rgba(225,245,255,0.6)', side * (0.12 + flap));
      ellipse(g, -0.1, side * 0.72, 0.17, 0.72, 'rgba(225,245,255,0.5)', -side * (0.2 - flap));
    }
    for (let i = 0; i < 6; i++) ellipse(g, -0.15 - i * 0.24, 0, 0.17, 0.13 - i * 0.008, i % 2 ? '#1d6f8a' : color);
    ellipse(g, 0.22, 0, 0.34, 0.23, color);
    ellipse(g, 0.62, 0, 0.22, 0.24, color);
    eyes(g, 0.72, 0.18, 0.15);
  },
};

class Insect {
  constructor(type, width, height, size) {
    const species = SPECIES[type];
    this.type = type;
    this.species = species;
    this.color = pick(species.colors);
    this.size = size * rand(0.85, 1.15);
    this.step = rand(0, TAU);
    this.age = rand(0, 10);
    this.wait = 0;
    this.nextDecision = rand(0.5, 1.5);
    this.nextSound = rand(0.3, 3);

    // Entra desde un borde de la pantalla
    const side = Math.floor(rand(0, 4));
    const margin = this.size * 1.5;
    this.x = side === 0 ? -margin : side === 1 ? width + margin : rand(0, width);
    this.y = side === 2 ? -margin : side === 3 ? height + margin : rand(0, height);
    this.angle = Math.atan2(height / 2 - this.y, width / 2 - this.x) + rand(-0.5, 0.5);
    this.target = this.angle;
  }

  update(dt, width, height, speedFactor) {
    this.age += dt;
    this.nextDecision -= dt;

    if (this.nextDecision <= 0) {
      this.nextDecision = rand(0.4, 1.8);
      this.target = this.angle + rand(-1.6, 1.6);
      // Las pausas invitan al gato a saltar encima
      if (Math.random() < this.species.pause) this.wait = rand(0.3, 1.2);
    }

    // Cerca del borde vuelve hacia el centro
    const margin = this.size * 1.2;
    const outside = this.x < margin || this.x > width - margin || this.y < margin || this.y > height - margin;
    if (outside) {
      this.target = Math.atan2(height / 2 - this.y, width / 2 - this.x);
      this.wait = 0;
    }

    const diff = Math.atan2(Math.sin(this.target - this.angle), Math.cos(this.target - this.angle));
    const maxTurn = this.species.turn * dt * (outside ? 2 : 1);
    this.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));

    if (this.wait > 0) {
      this.wait -= dt;
      this.step += dt * 2;
      return;
    }

    let heading = this.angle;
    let pace = 1;
    if (this.type === 'butterfly') {
      heading += Math.sin(this.age * 5) * 0.7;
    } else if (this.type === 'bee') {
      heading += Math.sin(this.age * 7) * 0.45;
    } else if (this.type === 'fly') {
      heading += Math.sin(this.age * 17) * 0.6;
      pace = 0.7 + Math.abs(Math.sin(this.age * 2.3)) * 0.6;
    }

    const speed = this.species.speed * pace * speedFactor;
    this.x += Math.cos(heading) * speed * dt;
    this.y += Math.sin(heading) * speed * dt;
    this.step += dt * 14 * Math.sqrt(speedFactor);
  }

  draw(g) {
    g.save();
    g.translate(this.x, this.y);
    g.rotate(this.angle);
    g.scale(this.size, this.size);
    DRAW[this.type](g, this.color, this.step);
    g.restore();
  }

  // Área de toque generosa: las patas no son precisas
  hit(x, y) {
    return Math.hypot(x - this.x, y - this.y) <= Math.max(48, this.size * 1.5);
  }
}
