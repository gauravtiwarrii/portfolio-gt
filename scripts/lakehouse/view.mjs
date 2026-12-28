/** Where the trees and people are drawn from: eye height over the water, 62 m out. Sizes are in metres. */
export const camera = { x: -13, height: 1.7, distance: 62, plane: 5 };

const azimuth = (-52 * Math.PI) / 180;
const elevation = (24 * Math.PI) / 180;
/** Low in the west in the morning, and the moon takes the same place at night. */
export const sun = [Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation)];
