// Geometry for the site's pattern: the eight-point star in the A.D.S Islam emblem, drawn as vectors.
const f = (n) => Math.round(n * 100) / 100;
const pt = (r, deg) => [f(r * Math.sin((deg * Math.PI) / 180)), f(-r * Math.cos((deg * Math.PI) / 180))];
const path = (pts) => `M${pts.map((p) => p.join(' ')).join('L')}Z`;
const INNER = Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8); // inner to outer radius of an {8/2} star

export const star = (R, inner = INNER, rot = 0) => path(Array.from({ length: 16 }, (_, i) => pt(i % 2 ? R * inner : R, rot + i * 22.5)));

/** The emblem's linework: outer star, eight petals and the inner rosette. */
export function rosette(R) {
  const d = [star(R), star(R * 0.88)];
  for (let k = 0; k < 8; k++) {
    const a = k * 45;
    d.push(path([pt(R * 0.83, a), pt(R * 0.62, a + 15), pt(R * 0.36, a + 13), pt(R * 0.24, a), pt(R * 0.36, a - 13), pt(R * 0.62, a - 15)]));
  }
  d.push(star(R * 0.3, 0.62, 22.5));
  return d.join('');
}

/** Seamless star-and-cross tile. */
export function tile(size, { stroke = '#fff', opacity = 1, width = 1, inner = true } = {}) {
  const c = size / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><g transform="translate(${c} ${c})" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="${width}"><path d="${star(c)}"/>${inner ? `<path d="${star(c * 0.5, INNER, 22.5)}"/>` : ''}</g></svg>`;
}

/** Large hero pattern: the emblem's star repeated outward and joined into a lattice. */
export function unfolding() {
  const R = 150;
  const step = R * 2;
  const cells = [];
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x || y) cells.push(`<use href="#ro" x="${x * step}" y="${y * step}"/>`);
  return `<defs><path id="ro" d="${rosette(R)}"/></defs>${cells.join('')}`;
}
