// portadas.js (ya está hecho): la portada de cada libro, dibujada en SVG con sus colores y una figura.
// La base guarda título y autor; cómo se ve cada portada lo sabe la página (por el id del libro).

const ESTILO = {
  1: { fondo: '#1f6f5c', tinta: '#f2c14e', figura: 'rio' }, // Los ríos profundos
  2: { fondo: '#7a2e1f', tinta: '#f4d6b0', figura: 'luna' }, // Pedro Páramo
  3: { fondo: '#1d3557', tinta: '#e63946', figura: 'rayuela' }, // Rayuela
  4: { fondo: '#2b2d42', tinta: '#edf2f4', figura: 'laberinto' }, // Ficciones
  5: { fondo: '#3d405b', tinta: '#f2cc8f', figura: 'num' }, // Trilce
  6: { fondo: '#6b705c', tinta: '#ffe8d6', figura: 'ave' }, // Aves sin nido
  7: { fondo: '#9c6644', tinta: '#fefae0', figura: 'puerta' }, // Tradiciones peruanas
  8: { fondo: '#264653', tinta: '#e9c46a', figura: 'ciudad' }, // La ciudad y los perros
  9: { fondo: '#111111', tinta: '#e76f51', figura: 'tunel' }, // El túnel
  10: { fondo: '#22223b', tinta: '#c9ada7', figura: 'sol' }, // Los heraldos negros
  11: { fondo: '#e9d8a6', tinta: '#6d4c3d', figura: 'luna' }, // Platero y yo
  12: { fondo: '#bc4749', tinta: '#f2e8cf', figura: 'molino' }, // Don Quijote
  13: { fondo: '#5f0f40', tinta: '#fb8b24', figura: 'monte' }, // Ollantay
  14: { fondo: '#386641', tinta: '#f2e8cf', figura: 'monte' }, // El mundo es ancho y ajeno
  15: { fondo: '#9d0208', tinta: '#ffba08', figura: 'sol' }, // Yawar fiesta
  16: { fondo: '#023e8a', tinta: '#90e0ef', figura: 'rio' }, // Cuentos andinos
};

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function figura(l) {
  const d = l.d;
  switch (l.fig) {
    case 'rio': return `<path d="M0 120 Q30 108 60 120 T120 120 V180 H0Z" fill="${d}" opacity=".9"/><path d="M0 138 Q30 126 60 138 T120 138" stroke="${l.c}" stroke-width="4" fill="none"/><path d="M10 110 L45 70 L70 95 L95 60 L120 100 V112 H10Z" fill="${d}" opacity=".35"/>`;
    case 'luna': return `<circle cx="78" cy="62" r="26" fill="${d}"/><circle cx="90" cy="54" r="22" fill="${l.c}"/><path d="M0 150 L120 132 V180 H0Z" fill="${d}" opacity=".3"/>`;
    case 'rayuela': return [0,1,2,3,4].map(i=>`<rect x="${i%2?62:34}" y="${150-i*22}" width="24" height="18" fill="none" stroke="${d}" stroke-width="3"/>`).join('')+`<circle cx="60" cy="32" r="10" fill="${d}"/>`;
    case 'laberinto': return [44,34,24,14].map((r,i)=>`<circle cx="60" cy="84" r="${r}" fill="none" stroke="${d}" stroke-width="3" stroke-dasharray="${40+i*10} 12"/>`).join('');
    case 'num': return `<text x="60" y="120" font-family="Georgia" font-size="84" font-weight="700" text-anchor="middle" fill="${d}">III</text>`;
    case 'ave': return `<path d="M20 90 Q45 60 60 84 Q75 60 100 90 Q75 76 60 98 Q45 76 20 90Z" fill="${d}"/><path d="M0 150 H120" stroke="${d}" stroke-width="2" opacity=".5"/>`;
    case 'puerta': return `<path d="M36 150 V82 Q60 50 84 82 V150Z" fill="none" stroke="${d}" stroke-width="4"/><circle cx="76" cy="116" r="3" fill="${d}"/>`;
    case 'ciudad': return [0,1,2,3,4].map(i=>`<rect x="${10+i*21}" y="${80+((i*37)%40)}" width="17" height="${100-((i*37)%40)}" fill="${d}" opacity="${.5+i*.1}"/>`).join('');
    case 'tunel': return [50,38,26,14].map((r,i)=>`<rect x="${60-r}" y="${84-r*1.2}" width="${r*2}" height="${r*2.4}" rx="${r}" fill="none" stroke="${d}" stroke-width="${4-i*.6}"/>`).join('');
    case 'sol': return `<circle cx="60" cy="80" r="20" fill="${d}"/>`+[...Array(12)].map((_,i)=>{const a=i*Math.PI/6;return `<line x1="${60+Math.cos(a)*28}" y1="${80+Math.sin(a)*28}" x2="${60+Math.cos(a)*40}" y2="${80+Math.sin(a)*40}" stroke="${d}" stroke-width="3"/>`}).join('');
    case 'molino': return `<rect x="54" y="80" width="12" height="70" fill="${d}"/>`+[0,1,2,3].map(i=>`<rect x="58" y="40" width="6" height="42" fill="${d}" transform="rotate(${i*90+20} 61 80)"/>`).join('');
    case 'monte': return `<path d="M0 150 L40 80 L62 112 L88 60 L120 150Z" fill="${d}"/><path d="M80 72 L88 60 L96 72Z" fill="${l.c}"/>`;
    default:
      return '';
  }
}

/** La portada del libro, como texto SVG. Un libro que no está en ESTILO sale gris, con su título */
export function portada(libro) {
  const e = ESTILO[libro.id] ?? { fondo: '#3a3f47', tinta: '#e8e3d8', figura: '' };
  const l = { c: e.fondo, d: e.tinta, fig: e.figura };
  // El título, en renglones de hasta 13 letras
  const renglones = libro.titulo.length > 12
    ? libro.titulo.split(' ').reduce((r, p) => {
      const u = r.at(-1);
      if (u && (u + ' ' + p).length <= 13) r[r.length - 1] = u + ' ' + p;
      else r.push(p);
      return r;
    }, [])
    : [libro.titulo];
  return `<svg viewBox="0 0 120 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="120" height="180" fill="${l.c}"/>${figura(l)}<rect width="5" height="180" fill="#000" opacity=".25"/>`
    + renglones.map((x, i) => `<text x="12" y="${22 + i * 14}" font-family="Georgia,serif" font-size="${renglones.length > 1 ? 12 : 13}" font-weight="700" fill="${l.d}">${esc(x)}</text>`).join('')
    + `<text x="12" y="172" font-family="Helvetica,Arial" font-size="7.5" fill="${l.d}" opacity=".85">${esc(libro.autor.toUpperCase())}</text></svg>`;
}
