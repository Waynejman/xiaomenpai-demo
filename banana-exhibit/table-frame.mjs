// Union of both models over the 101 selectable poses, with a full yaw orbit
// at the table camera's fixed pitch (+0.20 radians). Rounded outwards.
const radius = 2.62;
const top = 0.932;
const bottom = -2.905;

export function fixedTableFrame(w, h) {
  const margin = Math.max(5, Math.min(w, h) * .028);
  const scale = Math.min((w / 2 - margin) / radius, (h - 2 * margin) / (top - bottom));
  const cY = h / 2 + scale * (top + bottom) / 2;
  return {w, h, cY, scale};
}
