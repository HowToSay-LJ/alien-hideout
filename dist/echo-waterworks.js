export const waterworksId = 'echo-waterworks';

// Build a regular, editable workshop map using the same native objects as the palette.
export function makeWaterworks(newMap, item) {
  const map = Object.assign(newMap(), {
    id: waterworksId, name: '回声水站', width: 38, depth: 56, floors: 3,
    ammo: 44, seconds: 1800, hints: 6, boxLimit: 3,
  });
  let floor = 0;
  const place = (group, type, x, z, y, angle, scale) =>
    map.objects.push(item(group, type, x, z, y, floor, angle, scale));
  const prop = (type, x, z, scale = 1, angle = 0, y = 0) =>
    place('prop', type, x, z, y, angle, scale);
  const visitor = (type, x, z, y = 0, angle = 0, scale = 1) =>
    place('alien', type, x, z, y, angle, scale);
  const supply = (type, x, z, y = 0) => place('box', type, x, z, y, 0, 1);

  // Intake garden. The two basins lead to the pump house at the back.
  prop('pool', -5, 12, 1.3);
  prop('pool', -5, 3, 1.3);
  prop('bench', -11, 9, 1, 90);
  prop('tree', 8, 16, 1.15);
  prop('tree', -13, -7, 0.95);
  prop('tree', 12, -13, 1.1);
  prop('rock', 7, 5, 1.2);
  prop('rock', 9.5, 3.8, 0.75);
  prop('house', -4, -14, 1.25);
  prop('ladder', -6, -10.54, 1.08);
  prop('platform', 5, -14, 1.2);
  prop('fence', 5, -17, 1.15);
  prop('fence', -10, -18.5);
  prop('fence', -15, -18.5);
  visitor('wood', 8.15, 16.30, 1.20, 15, 1.15);
  visitor('shell', -8.35, 13.35, 0.34, 20);
  visitor('mineral', 8.45, 5.65, 0.03, 35, 1.2);
  visitor('mushroom', -7.98, -12.20, 0, -75);
  visitor('sprout', -11.54, -5.38, 5.70, 30, 1.08);
  visitor('machine', 4.2, -15, 2.592, 30);
  supply('radar', 1.8, 7);

  // Service lane. The van, bench and low terraces are stepping stones up to the roofs.
  floor = 1;
  prop('car', 8, 15, 1.05);
  prop('car', 12.2, 15, 1.05);
  prop('bench', 5, 7, 1.25);
  prop('rock', -10, 10, 0.95);
  prop('rock', -12, 9.5, 0.8);
  prop('house', -7, 2, 1.2);
  prop('house', -7, -12, 1.2);
  prop('house', 6, -13, 1.4);
  prop('platform', -7, -5, 1.1);
  prop('platform', 0, -12, 1.25);
  prop('ladder', -8.4, 5.25, 1.1);
  prop('ladder', 4, -9.10, 1.25);
  prop('pool', 9, -2);
  prop('tree', -13, -19, 1.05);
  prop('fence', 11, -8.5, 1);
  prop('fence', 14, -12, 1, 90);
  visitor('coil', 8.00, 14.72, 2.17, -20);
  visitor('curledleaf', 5.9, 7.08, 1.10, 30);
  visitor('geode', -10.8, 10.92, 0, 10);
  visitor('wood', -8.45, 5.18, 1.45, 0);
  visitor('machine', -7.8, -4.65, 2.376, 185, 1.05);
  visitor('mineral', -4.96, 1.16, 7.152, 0, 0.91);
  visitor('pinecone', -7.45, -12.05, 6.43, -35, 0.95);
  visitor('iceblade', 10.8, -2.8, 0.26, 55);
  supply('thermal', -1.8, -11.2, 2.70);

  // The high reservoir is ringed by a service walk. Its interior is visible from above.
  floor = 2;
  prop('platform', 2, -11, 2.8);
  prop('pool', 2, -11, 1.65, 0, 6.048);
  prop('platform', 2, 0, 1.7);
  prop('platform', 2, 6.5, 1);
  prop('ladder', 4, -3.70, 1.20);
  prop('house', -10, 7, 1.05);
  prop('tree', 12, 13, 1.2);
  prop('tree', 9, 20, 0.8);
  prop('bench', -7, 17, 1, -25);
  prop('rock', -11.5, -9, 1.15);
  prop('rock', -13, -11, 0.85);
  prop('fence', -4, -18.2, 1.05, 0, 6.048);
  prop('fence', 2, -18.2, 1.05, 0, 6.048);
  prop('fence', 8, -18.2, 1.05, 0, 6.048);
  visitor('mushroom', 12.55, 12.64, 0, 90, 1.05);
  visitor('humanoid', -10.93, 9.90, 0, -10, 1);
  visitor('mineral', -12.65, -8.06, 0, -45, 0.95);
  visitor('machine', 5.55, 1.42, 3.672, 90);
  visitor('shell', 2.80, -11.50, 6.477, 150, 0.85);
  visitor('coil', -3.5, -17.8, 6.048, -15, 0.95);
  supply('thermal', -4.3, 11.5);
  return map;
}
