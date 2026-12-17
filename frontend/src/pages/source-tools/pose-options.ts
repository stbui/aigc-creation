// A chip stores angle and gesture independently so deleting one pair leaves the others intact.
export const poseAngles = ['正面', '侧面', '背面'];
const angleOf = (chip: string) => chip.split('·')[0];
const gestureOf = (chip: string) => chip.split('·')[1];
const unique = (items: string[]) => [...new Set(items.filter(Boolean))];

export function poseActive(chips: string[], label: string): boolean {
  if (label === '正侧背一套') return poseAngles.every(angle => chips.some(item => angleOf(item) === angle));
  return chips.some(item => angleOf(item) === label || gestureOf(item) === label);
}

export function togglePose(chips: string[], label: string): string[] {
  if (label === '正侧背一套') {
    if (poseActive(chips, label)) return chips.filter(item => !angleOf(item));
    return poseAngles.reduce((list, angle) => poseActive(list, angle) ? list : togglePose(list, angle), chips);
  }
  if (poseAngles.includes(label)) {
    if (poseActive(chips, label)) return chips.filter(item => angleOf(item) !== label);
    const paired = unique(chips.filter(angleOf).map(gestureOf));
    return chips.concat(paired.length ? paired.map(hand => label + '·' + hand) : [label]);
  }
  const angles = unique(chips.map(angleOf));
  if (poseActive(chips, label)) {
    const remaining = chips.filter(item => gestureOf(item) !== label);
    return remaining.concat(angles.filter(angle => !poseActive(remaining, angle)));
  }
  if (!angles.length) return [...chips, '·' + label];
  const next = [...chips];
  for (const angle of angles) {
    const index = next.indexOf(angle);
    next[index < 0 ? next.length : index] = angle + '·' + label;
  }
  return next;
}
