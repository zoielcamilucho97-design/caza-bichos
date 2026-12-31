// Fondos dibujados por código.
// edge: color de patas y antenas · light: fondo claro (texto oscuro y sombra bajo los insectos)
const BACKGROUNDS = (() => {
  // Azar con semilla: cada fondo sale igual al redibujarlo
  function seeded(seed) {
    return (min, max) => {
      seed = (seed * 16807) % 2147483647;
      return min + (seed / 2147483647) * (max - min);
    };
  }

  function fill(g, w, h, top, bottom) {
    const gradient = g.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
  }

  // Repite un dibujo en lugares al azar, según el área de la pantalla
  function scatter(w, h, areaPerItem, random, paintItem) {
    const total = Math.round((w * h) / areaPerItem);
    for (let i = 0; i < total; i++) paintItem(random(0, w), random(0, h));
  }

  function dot(g, x, y, rx, ry, color, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }

  function stroke(g, color, width, path) {
    g.beginPath();
    path();
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.stroke();
  }

  function pebble(g, x, y, r, random, color) {
    const angle = random(0, 3);
    dot(g, x + 2, y + 3, r, r * 0.7, 'rgba(0,0,0,0.22)', angle);
    dot(g, x, y, r, r * 0.7, color, angle);
    dot(g, x - r * 0.25, y - r * 0.2, r * 0.4, r * 0.22, 'rgba(255,255,255,0.18)', angle);
  }

  return {
    grass: {
      name: 'Pasto',
      edge: '#f4f7f5',
      light: false,
      paint(g, w, h) {
        const random = seeded(7);
        fill(g, w, h, '#2f6b2a', '#1e4d1f');
        scatter(w, h, 420, random, (x, y) => {
          const color = ['#3f8a34', '#4f9c3b', '#2a5f27', '#5cab45'][Math.floor(random(0, 4))];
          stroke(g, color, 2, () => {
            g.moveTo(x, y);
            g.quadraticCurveTo(x + random(-4, 4), y - 8, x + random(-9, 9), y - random(10, 22));
          });
        });
        scatter(w, h, 60000, random, (x, y) => {
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            dot(g, x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, 4, 'rgba(255,255,255,0.75)');
          }
          dot(g, x, y, 3, 3, '#e8c33a');
        });
      },
    },

    desert: {
      name: 'Desierto',
      edge: '#2b1d10',
      light: true,
      paint(g, w, h) {
        const random = seeded(19);
        fill(g, w, h, '#efd298', '#d9a963');
        for (let y = 40; y < h + 60; y += 85) {
          const phase = random(0, 6);
          for (const [offset, color] of [[0, 'rgba(160,105,45,0.28)'], [-6, 'rgba(255,240,200,0.6)']]) {
            stroke(g, color, 6, () => {
              for (let x = 0; x <= w + 20; x += 20) {
                const wave = y + offset + Math.sin(x / 90 + phase) * 18;
                if (x === 0) g.moveTo(x, wave);
                else g.lineTo(x, wave);
              }
            });
          }
        }
        scatter(w, h, 700, random, (x, y) => dot(g, x, y, 1.4, 1.4, 'rgba(130,85,35,0.35)'));
        scatter(w, h, 55000, random, (x, y) => pebble(g, x, y, random(5, 13), random, '#b4844c'));
      },
    },

    snow: {
      name: 'Nieve',
      edge: '#14233a',
      light: true,
      paint(g, w, h) {
        const random = seeded(31);
        fill(g, w, h, '#eef6fd', '#cfe2f3');
        scatter(w, h, 30000, random, (x, y) => {
          dot(g, x, y, random(30, 90), random(12, 30), 'rgba(255,255,255,0.5)');
          dot(g, x, y + 16, random(20, 60), random(5, 10), 'rgba(120,165,205,0.16)');
        });
        scatter(w, h, 9000, random, (x, y) => {
          const r = random(3, 7);
          stroke(g, 'rgba(110,160,205,0.5)', 1.2, () => {
            for (let i = 0; i < 3; i++) {
              const a = (i / 3) * Math.PI;
              g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
              g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
            }
          });
        });
      },
    },

    dirt: {
      name: 'Tierra',
      edge: '#f4f7f5',
      light: false,
      paint(g, w, h) {
        const random = seeded(43);
        fill(g, w, h, '#6b4a30', '#4a3220');
        scatter(w, h, 250, random, (x, y) => {
          const color = ['rgba(30,18,10,0.45)', 'rgba(150,110,75,0.35)', 'rgba(95,65,40,0.6)'][Math.floor(random(0, 3))];
          dot(g, x, y, random(1, 3.5), random(1, 3), color);
        });
        scatter(w, h, 22000, random, (x, y) => pebble(g, x, y, random(5, 15), random, '#8a7360'));
        scatter(w, h, 60000, random, (x, y) => {
          stroke(g, '#a98552', 3, () => {
            g.moveTo(x, y);
            g.lineTo(x + random(-30, 30), y + random(-18, 18));
          });
        });
      },
    },

    night: {
      name: 'Noche',
      edge: '#f4f7f5',
      light: false,
      paint(g, w, h) {
        const random = seeded(59);
        fill(g, w, h, '#122f3f', '#0f2a20');
        scatter(w, h, 14000, random, (x, y) => dot(g, x, y, 1.5, 1.5, 'rgba(255,255,220,0.45)'));
      },
    },
  };
})();
