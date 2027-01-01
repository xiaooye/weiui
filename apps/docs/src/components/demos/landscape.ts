/** A picture drawn on the spot, so that a demo asks the network for none: a sky, a sun, hills. */
export function landscape(hue: number, width: number, height: number): string {
  const x = (share: number) => Math.round(width * share);
  const y = (share: number) => Math.round(height * share);
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
    `<linearGradient id="sky" x2="0" y2="1"><stop stop-color="hsl(${hue} 45% 58%)"/><stop offset="1" stop-color="hsl(${hue + 40} 55% 80%)"/></linearGradient>`,
    `<path fill="url(#sky)" d="M0 0h${width}v${height}H0z"/>`,
    `<circle cx="${x(0.68)}" cy="${y(0.34)}" r="${Math.round(Math.min(width, height) * 0.13)}" fill="hsl(${hue + 40} 80% 92%)"/>`,
    `<path fill="hsl(${hue} 32% 36%)" d="M0 ${y(0.72)}Q${x(0.3)} ${y(0.5)} ${x(0.62)} ${y(0.7)}T${width} ${y(0.62)}V${height}H0z"/>`,
    `<path fill="hsl(${hue} 36% 24%)" d="M0 ${y(0.88)}Q${x(0.4)} ${y(0.68)} ${width} ${y(0.84)}V${height}H0z"/>`,
    "</svg>",
  ].join("");
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
