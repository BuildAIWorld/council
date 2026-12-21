// Artistic scene only. All distances are local to the stage, never world coordinates.
export type Shape =
  'box' | 'ball' | 'rock' | 'column' | 'cone' | 'skirt' | 'fluted' | 'silk' | 'roof'
export interface Joint {
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number }
  scale: { x: number; y: number; z: number }
}
export type Part = (
  parent: Joint,
  shape: Shape | null,
  x: number,
  y: number,
  z: number,
  w?: number,
  h?: number,
  d?: number,
  color?: number,
) => Joint

const gold = 0xffba42,
  light = 0xffec9b,
  marble = 0xfff1ca,
  ink = 0x201b32
const robes = [
  [0xffbc86, 0x84311c, 0xba3448, 0xffca5b],
  [0xb37552, 0x211931, 0x117e91, 0x8affdf],
  [0xffce94, 0xffedc1, 0x30548d, 0xffc96a],
  [0xe8a16a, 0x291734, 0x732f83, 0xf9b8ff],
  [0xf8b47a, 0xe2f0ff, 0x1e8b92, 0xffe8a8],
  [0xcf8153, 0x452022, 0x263f7b, 0xffaf32],
] as const

export function guardian(part: Part, root: Joint, index: number) {
  const [skin, hair, cloth, trim] = robes[index]!
  const side = index % 2 ? 1 : -1
  const gem = [0x33fff4, 0xff7640, 0x48b7ff, 0xff6494, 0x13ebd7, 0xff5022][index]!
  const brass = 0xb96218
  const elder = index === 2 || index === 5
  const warrior = index === 1 || index === 5
  const chest = part(root, null, 0, -0.16, 0)
  const head = part(chest, null, 0, 0.12, 0.04)
  for (const k of [-1, 1]) {
    part(root, 'ball', k * 0.32, -2.71, 0.123, 0.399, 0.36, 0.65, cloth)
    part(root, 'column', k * 0.32, -2.63, 0.035, 0.384, 0.19, 0.435, gold)
  }
  part(root, 'column', 0, -2.932, 0, 1.916, 0.195, 1.916, gold)
  part(root, 'column', 0, -3.079, 0, 1.788, 0.183, 1.788, marble)
  for (let i = 0; i < 8; i++) {
    part(
      root,
      'rock',
      0.67 * Math.sin(i * 2.4),
      -3.53,
      0.65 * Math.cos(i * 2.4),
      0.827,
      1.22 + 0.46 * Math.sin(i),
      0.8,
      i % 2 ? 0x366389 : 0x4494a6,
    )
  }
  const cape = part(chest, null, 0, -0.38, -0.32)
  part(cape, 'skirt', 0, -1.09, 0, 1.96, 2.29, 0.73, cloth)
  part(cape, 'skirt', 0, -2.23, 0, 1.98, 0.085, 0.75, gold)
  part(chest, 'skirt', 0, -1.81, 0, 1.49, 1.42, 1, marble)
  part(chest, 'ball', 0, -0.85, 0, 1.28, 1.35, 0.83, cloth)
  part(chest, 'column', 0, -1.28, 0, 1.03, 0.18, 0.82, gold)
  part(chest, 'column', 0, -0.28, 0, 0.52, 0.48, 0.52, skin)
  part(chest, 'ball', 0, -0.36, 0, 1.26, 0.32, 0.86, gold)
  part(chest, 'box', 0, -0.85, 0.4, 0.23, 1.13, 0.1, trim).rotation.z = -0.65
  part(chest, 'rock', 0, -0.45, 0.47, 0.27, 0.32, 0.14, trim)
  // Raised seams, layered collar, and a gem set into the sash.
  for (const k of [-1, 1]) {
    part(chest, 'ball', k * 0.285, -0.579, 0.366, 0.11, 0.715, 0.105, gold).rotation.z = -k * 0.89
    part(chest, 'ball', k * 0.298, -0.65, 0.341, 0.054, 0.661, 0.072, trim).rotation.z = -k * 0.89
    part(chest, 'box', k * 0.113, -0.85, 0.445, 0.026, 1.09, 0.027, brass).rotation.z = -0.65
    for (let j = 0; j < 4; j++) {
      part(
        chest,
        'rock',
        k * (0.21 + 0.087 * j),
        -0.677 + 0.074 * j,
        0.429 - 0.028 * j,
        0.064,
        0.081,
        0.072,
        light,
      )
    }
  }
  // The embroidered diamonds follow the diagonal of the sash.
  for (let j = -2; j <= 2; j++) {
    const x = 0.114 * j
    const y = -0.85 + 0.15 * j
    part(chest, 'box', x, y, 0.455, 0.085, 0.085, 0.016, brass).rotation.z = 0.135
    part(chest, 'rock', x, y, 0.466, 0.059, 0.072, 0.022, j === 0 ? gem : light)
  }
  part(chest, 'rock', 0, -0.45, 0.546, 0.193, 0.229, 0.08, gold)
  part(chest, 'rock', 0, -0.45, 0.589, 0.109, 0.155, 0.064, gem)
  part(chest, 'column', 0, -1.308, 0, 1.05, 0.063, 0.84, brass)
  part(chest, 'rock', 0, -1.275, 0.418, 0.293, 0.264, 0.146, gold)
  part(chest, 'rock', 0, -1.275, 0.494, 0.139, 0.113, 0.04, gem)
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.316
    part(
      chest,
      'ball',
      0.62 * Math.sin(a),
      -1.925,
      0.426 * Math.cos(a),
      0.082,
      1.11,
      0.075,
      j % 2 ? 0xf4cd87 : 0xe1b973,
    ).rotation.z = 0.18 * Math.sin(a)
  }
  part(chest, 'skirt', 0, -2.42, 0, 1.48, 0.091, 1, gold)
  part(head, 'silk', 0, 0.38, 0, 1.08, 1.17, 0.99, skin)
  part(head, 'ball', 0, 0.64, -0.14, 1.17, 0.96, 1, hair)
  part(head, 'silk', 0, 0.285, 0.489, 0.104, 0.127, 0.097, skin)
  part(head, 'ball', 0, 0.136, 0.427, 0.135, 0.026, 0.038, 0xa44734)
  const arms: Joint[] = [],
    eyes: Joint[] = []
  for (const k of [-1, 1]) {
    part(head, 'ball', k * 0.5, 0.33, 0, 0.17, 0.25, 0.16, skin)
    const eye = part(head, null, k * 0.2, 0.365, 0.452)
    eyes.push(eye)
    eye.rotation.y = k * 0.35
    part(eye, 'silk', 0, 0, 0.005, 0.143, 0.166, 0.058, 0xfff0d8)
    part(eye, 'silk', -side * 0.018, -0.008, 0.023, 0.108, 0.15, 0.064, ink)
    part(eye, 'silk', -side * 0.018, -0.025, 0.047, 0.069, 0.087, 0.027, 0x844122)
    part(eye, 'silk', -side * 0.018, 0.002, 0.056, 0.06, 0.096, 0.025, 0x190e28)
    part(eye, 'silk', -0.014 - side * 0.018, 0.035, 0.072, 0.038, 0.038, 0.016, 0xfff9cf)
    part(eye, 'ball', 0, 0.065, 0.034, 0.173, 0.035, 0.043, ink).rotation.z = k * 0.14
    if (!elder)
      part(head, 'ball', k * 0.276, 0.233, 0.398, 0.111, 0.032, 0.033, 0xdb7755).rotation.y =
        k * 0.48
    part(
      head,
      'ball',
      k * 0.207,
      0.509,
      0.451,
      0.196,
      0.045,
      0.069,
      elder ? hair : ink,
    ).rotation.z = k * 0.14
    for (let j = 0; j < 4; j++) {
      part(
        head,
        'ball',
        k * (0.12 + j * 0.12),
        0.91 - 0.047 * j * j,
        0.27 - j * 0.064,
        0.37,
        0.39,
        0.43,
        hair,
      )
      if (!warrior && !elder) {
        part(
          head,
          'ball',
          k * (0.48 + 0.035 * j),
          0.35 - j * 0.26,
          -0.19 - j * 0.09,
          0.32,
          0.78,
          0.54,
          hair,
        )
      }
      if (elder)
        part(
          head,
          'ball',
          k * (0.065 + j * 0.1),
          -0.036 + j * 0.088,
          0.342 - j * 0.027,
          0.28,
          0.55,
          0.31,
          hair,
        )
    }
    if (elder)
      part(head, 'ball', k * 0.142, 0.177, 0.494, 0.36, 0.136, 0.128, hair).rotation.z = -k * 0.28
    if (elder) {
      for (let j = 0; j < 5; j++) {
        const lock = part(
          head,
          'ball',
          k * (0.048 + j * 0.082),
          -0.128 + j * 0.08,
          0.423 - j * 0.038,
          0.102,
          0.409,
          0.146,
          hair,
        )
        lock.rotation.z = k * 0.31
      }
    }
    if (!warrior) {
      // Twisted locks and a double row of laurel leaves follow the temples.
      for (let j = 0; j < 6; j++) {
        const a = 0.18 + j * 0.252
        const x = k * 0.586 * Math.sin(a),
          z = 0.55 * Math.cos(a)
        part(head, 'ball', x, 0.692 + 0.025 * j, z, 0.111, 0.224, 0.09, brass).rotation.z = k * 0.93
        part(head, 'ball', x, 0.757 + 0.017 * j, z + 0.04, 0.064, 0.162, 0.06, light).rotation.z =
          k * 0.93
        if (!elder) {
          const lock = part(
            head,
            'ball',
            k * (0.422 + 0.052 * Math.sin(j * 1.95)),
            0.67 - j * 0.14,
            0.245 - 0.039 * j,
            0.215,
            0.354,
            0.22,
            hair,
          )
          lock.rotation.z = k * (0.38 * Math.sin(j * 1.63))
        }
      }
      part(head, 'rock', k * 0.552, 0.052, 0.14, 0.113, 0.194, 0.092, gem)
      part(head, 'rock', k * 0.515, 0.145, 0.107, 0.095, 0.24, 0.1, gold)
      for (let j = 0; j < 5; j++) {
        const a = 0.19 + j * 0.3
        part(
          head,
          'ball',
          k * 0.56 * Math.sin(a),
          0.794 + (0.102 * j) / 5,
          0.57 * Math.cos(a),
          0.144,
          0.31,
          0.094,
          j % 2 ? light : gold,
        ).rotation.z = -k * 0.77
      }
    }
    const arm = part(chest, null, k * 0.586, -0.505, 0)
    arms.push(arm)
    part(arm, 'ball', 0, -0.33, 0, 0.405, 0.87, 0.405, skin)
    part(arm, 'ball', 0, 0, 0, 0.57, 0.45, 0.62, gold)
    part(arm, 'ball', 0, 0.084, 0, 0.52, 0.39, 0.55, cloth)
    part(arm, 'column', 0, -0.183, 0, 0.46, 0.067, 0.459, trim)
    for (let n = 0; n < 3; n++) {
      part(
        arm,
        'ball',
        k * 0.04,
        -0.099 - n * 0.082,
        0,
        0.54 - n * 0.037,
        0.171,
        0.557 - n * 0.043,
        n === 1 ? brass : gold,
      )
    }
    // Tapered scales overlap the outer edge of the shoulder guard.
    for (let j = 0; j < 4; j++) {
      const a = 0.37 + 0.39 * j
      const scale = part(
        arm,
        'rock',
        k * 0.23 * Math.sin(a),
        -0.091,
        0.266 * Math.cos(a),
        0.111,
        0.205 - j * 0.016,
        0.096,
        j % 2 ? trim : gold,
      )
      scale.rotation.z = k * 0.29
      scale.rotation.y = k * a
    }
    part(arm, 'rock', 0, 0.045, 0.291, 0.165, 0.211, 0.056, gold)
    part(arm, 'rock', 0, 0.045, 0.322, 0.085, 0.124, 0.042, gem)
    const forearm = part(arm, null, 0, -0.635, 0)
    forearm.rotation.x = -1.18
    part(forearm, 'ball', 0, -0.29, 0, 0.31, 0.79, 0.31, skin)
    part(forearm, 'column', 0, -0.34, 0, 0.339, 0.35, 0.343, gold)
    part(forearm, 'column', 0, -0.32, 0, 0.352, 0.161, 0.359, cloth)
    part(forearm, 'column', 0, -0.543, 0, 0.291, 0.046, 0.287, light)
    part(forearm, 'rock', 0, -0.318, 0.175, 0.11, 0.163, 0.053, gem)
    part(forearm, 'silk', 0, -0.703, 0, 0.309, 0.282, 0.193, skin)
    for (let f = 0; f < 4; f++) {
      const finger = part(
        forearm,
        'silk',
        k * (f - 1.5) * 0.073,
        -0.846 + Math.abs(f - 1) * 0.02,
        0.006,
        0.079,
        0.203 - f * 0.009,
        0.095,
        skin,
      )
      finger.rotation.x = -0.25
      finger.rotation.z = k * (f - 1.5) * 0.07
    }
    part(forearm, 'ball', -k * 0.14, -0.72, 0.04, 0.117, 0.207, 0.125, skin)
  }
  if (warrior) {
    part(head, 'ball', 0, 0.859, -0.03, 1.245, 0.72, 1.16, gold)
    for (let j = -5; j <= 5; j++) {
      const a = j * 0.235
      const stud = part(
        head,
        'rock',
        0.62 * Math.sin(a),
        0.842,
        0.577 * Math.cos(a) - 0.03,
        0.077,
        0.124,
        0.052,
        j % 2 ? light : brass,
      )
      stud.rotation.y = a
    }
    part(head, 'ball', 0, 1.118, -0.17, 0.264, 0.305, 1.056, brass)
    for (let i = 0; i < 11; i++) {
      const a = i * 0.221 - 0.74
      const feather = part(
        head,
        'ball',
        0,
        0.939 + 0.419 * Math.cos(a),
        -0.112 - 0.66 * Math.sin(a),
        0.164,
        0.378,
        0.19,
        i % 2 ? cloth : index === 1 ? 0x45bdd0 : 0xbb3325,
      )
      feather.rotation.x = -a
    }
    for (const k of [-1, 1]) {
      part(head, 'ball', k * 0.535, 0.714, 0.185, 0.196, 0.391, 0.391, brass)
      part(head, 'ball', k * 0.561, 0.714, 0.198, 0.189, 0.304, 0.304, gold)
      part(head, 'rock', k * 0.654, 0.714, 0.2, 0.058, 0.151, 0.151, gem)
    }
    for (const k of [-1, 1])
      part(head, 'box', k * 0.487, 0.488, 0.266, 0.118, 0.542, 0.28, gold).rotation.x = -0.3
  }
  part(head, 'column', 0, 0.728, 0, 1.182, 0.098, 1.151, gold)
  part(head, 'rock', 0, 0.708, 0.576, 0.202, 0.285, 0.098, trim)
  part(head, 'rock', 0, 0.708, 0.635, 0.133, 0.179, 0.048, gem)
  return (t: number, pointerX: number, pointerY: number) => {
    const beat = t * (1.41 + index * 0.107) + index * 2.34
    const gesture = Math.pow(0.5 + 0.5 * Math.sin(beat * 0.357 + Math.sin(t * 0.394)), 4)
    chest.position.y = -0.16 + 0.039 * Math.sin(beat)
    chest.rotation.x = 0.065 + 0.044 * Math.sin(beat * 0.53)
    head.rotation.y = -side * 0.18 + 0.13 * Math.sin(beat * 0.414) + pointerX * 0.24
    head.rotation.x = 0.21 + 0.084 * Math.cos(beat * 0.63) + gesture * 0.119 - pointerY * 0.14
    const blink = Math.pow(Math.max(0, Math.cos(0.83 + beat * 0.93 + 0.33 * Math.sin(beat))), 250)
    for (const eye of eyes) eye.scale.y = 1 - 0.96 * blink
    arms.forEach((arm, i) => {
      const reach = (i ? 1 : -1) === -side
      arm.rotation.x = reach ? -0.54 - gesture * 0.59 : -0.104 - 0.086 * Math.sin(beat)
      arm.rotation.z = (i ? 1 : -1) * (0.21 + gesture * (reach ? 0.18 : 0.035))
    })
    cape.rotation.x = 0.21 + 0.115 * Math.sin(beat * 1.25) + 0.041 * Math.cos(beat * 2.58)
    cape.rotation.z = 0.11 * Math.sin(beat * 0.88)
  }
}

export function olympus(part: Part, root: Joint) {
  const peaks: Joint[] = [],
    flags: Joint[] = [],
    falls: Joint[] = []
  const birds = Array.from({ length: 9 }, () => {
    const bird = part(root, null, 0, 0, 0)
    const wings = [-1, 1].map((k) =>
      part(bird, 'ball', k * 0.126, 0, 0, 0.298, 0.044, 0.12, 0x194464),
    )
    return { bird, wings }
  })
  const ridge = [0x457598, 0x4989a1, 0x356084, 0x699eac]
  for (let i = -8; i <= 8; i++) {
    const hill = part(
      root,
      null,
      i * 1.87,
      Math.sin(i * 7.4) * 1.42 - 1.86,
      -4 - Math.cos(i) * 1.23,
    )
    peaks.push(hill)
    for (let k = 0; k < 5; k++) {
      const height = 2.69 + Math.cos(i * 2.4 + k * 8.3) * 1.39
      const x = (k - 2) * 0.66
      part(
        hill,
        'rock',
        x - 0.21,
        height * 0.29,
        k * 0.25,
        2.05,
        height * 1.31,
        2.21,
        ridge[(i + k + 14) % 4]!,
      ).rotation.z = -0.23
      part(
        hill,
        'rock',
        x - 0.26,
        height * 0.727,
        k * 0.25,
        0.89,
        height * 0.37,
        1.0,
        0x98c5dc,
      ).rotation.z = 0.16
      part(
        hill,
        'cone',
        x,
        0,
        k * 0.25,
        3.8,
        height * 2.2,
        3.4,
        ridge[(i + k + 12) % 4]!,
      ).rotation.z = 0.12
      part(
        hill,
        'cone',
        x - height * 0.108,
        height * 0.86,
        k * 0.25,
        0.88,
        height * 0.49,
        0.79,
        0xd7eced,
      ).rotation.z = 0.12
    }
  }
  function temple(x: number, y: number, z: number, size: number) {
    const base = part(root, null, x, y, z, size, size, size)
    for (let j = 0; j < 23; j++) {
      const a = j * 2.4
      part(
        base,
        'rock',
        Math.cos(a) * 2.03,
        -1.56 - (j % 5) * 0.47,
        Math.sin(a) * 1.36,
        1.7,
        1.9 + (j % 3) * 0.61,
        1.91,
        ridge[j % 4]!,
      ).rotation.z = Math.sin(a) * 0.47
    }
    for (let j = 0; j < 3; j++)
      part(base, 'box', 0, j * 0.126, 0, 5.6 - 0.3 * j, 0.16, 3.36 - 0.32 * j, marble)
    for (let j = -3; j <= 3; j++) {
      // Paired volutes on the front capitals and a narrow abacus.
      for (const k of [-1, 1]) {
        const x = j * 0.742 + k * 0.151
        part(base, 'ball', x, 2.004, 1.202, 0.152, 0.152, 0.09, marble)
        part(base, 'ball', x, 2.004, 1.247, 0.072, 0.072, 0.05, 0x9f481d)
      }
      part(base, 'box', j * 0.742, 2.091, 1.01, 0.498, 0.055, 0.47, light)
      for (const depth of [-1, 1]) {
        part(base, 'fluted', j * 0.742, 1.22, depth, 0.301, 1.89, 0.301, marble)
        for (const h of [0.531, 1.94]) {
          part(base, 'column', j * 0.742, h, depth, 0.373, 0.078, 0.373, marble)
          part(base, 'column', j * 0.742, h + 0.057, depth, 0.335, 0.04, 0.335, gold)
        }
        for (const h of [0.4, 2.05])
          part(base, 'box', j * 0.742, h, depth, 0.395, 0.177, 0.402, gold)
      }
    }
    // Recessed cella, colonnade, stepped cornice and sun relief.
    part(base, 'box', 0, 1.15, -0.32, 3.28, 2.01, 0.56, 0x774130)
    part(base, 'box', 0, 1.147, 0.023, 1.197, 1.899, 0.15, gold)
    part(base, 'box', 0, 1.147, 0.108, 0.937, 1.794, 0.069, light)
    for (let j = -2; j <= 2; j++) {
      part(base, 'box', j * 0.49, 0.99, 0.162, 0.061, 1.97, 0.055, 0xce8225)
    }
    for (let j = 0; j < 5; j++) {
      part(base, 'box', 0, 0.33 - j * 0.09, 1.47 + j * 0.17, 2.65 + 0.07 * j, 0.111, 0.29, marble)
    }
    part(base, 'box', 0, 2.117, 0, 5.46, 0.106, 3.02, gold)
    for (let i = -10; i <= 10; i++) {
      part(base, 'box', i * 0.237, 2.241, 1.481, 0.116, 0.143, 0.087, i % 3 === 0 ? gold : 0xd7a762)
    }
    part(base, 'box', 0, 2.359, 0, 5.71, 0.117, 3.168, 0xe98d1c)
    part(base, 'box', 0, 2.234, 0, 5.32, 0.242, 2.94, marble)
    part(base, 'roof', 0, 2.35, 0, 5.6, 0.945, 3.13, gold)
    part(base, 'roof', 0, 2.371, 0.062, 4.74, 0.709, 3.13, marble)
    part(base, 'roof', 0, 2.416, 0.121, 4.336, 0.614, 3.08, 0x984216)
    // A continuous cornice ties the roof to two hanging temple standards.
    part(base, 'box', 0, 2.417, 1.61, 5.46, 0.046, 0.06, light)
    for (const k of [-1, 1]) {
      const x = k * 1.11
      part(base, 'box', x, 1.506, 0.47, 0.332, 1.13, 0.038, 0x9e2130)
      part(base, 'box', x, 1.005, 0.49, 0.333, 0.066, 0.024, light)
      part(base, 'rock', x, 1.54, 0.508, 0.211, 0.338, 0.061, gold)
      part(base, 'rock', x, 1.54, 0.547, 0.077, 0.145, 0.028, light)
    }
    part(base, 'ball', 0, 2.656, 1.692, 0.408, 0.408, 0.161, light)
    for (let j = -4; j <= 4; j++) {
      const a = j * 0.39
      part(
        base,
        'box',
        0.59 * Math.sin(a),
        2.5 + 0.343 * Math.cos(a),
        1.692,
        0.047,
        0.236,
        0.048,
        gold,
      ).rotation.z = -a
    }
    for (const k of [-1, 1]) {
      part(base, 'box', 1.39 * k, 2.89, 0, 3.034, 0.084, 3.251, marble).rotation.z = -k * 0.324
      for (let j = 0; j < 4; j++)
        part(base, 'rock', k * (0.84 + 0.325 * j), 2.552, 1.669, 0.162, 0.154, 0.071, gold)
      part(base, 'rock', k * 2.681, 2.598, 1.532, 0.146, 0.345, 0.129, light)
    }
    for (let j = -2; j <= 2; j++) {
      const petal = part(base, 'rock', j * 0.095, 3.36, 1.52, 0.112, 0.46 - Math.abs(j) * 0.076, 0.11, j % 2 ? light : gold)
      petal.rotation.z = -0.43 * j
    }
    for (const k of [-1, 1]) {
      part(base, 'column', k * 2.8, 1.25, 0, 0.05, 2.8, 0.05, gold)
      const flag = part(base, null, k * 2.8, 2.51, 0)
      flags.push(flag)
      part(base, 'rock', k * 2.8, 2.8, 0, 0.134, 0.22, 0.134, light)
      part(flag, 'box', 0.41, 0, 0, 0.82, 0.436, 0.033, 0xa41e37)
      part(flag, 'box', 0.405, 0.2, 0, 0.81, 0.032, 0.052, gold)
      part(flag, 'rock', 0.331, 0, 0.022, 0.18, 0.256, 0.051, light)
      for (let s = 0; s < 7; s++) {
        falls.push(
          part(
            base,
            'column',
            k * (1.44 + s * 0.056),
            -2.2,
            1.88 + 0.036 * s,
            0.12,
            4.8,
            0.16,
            s % 3 === 0 ? 0xbcffff : 0x5ae2e6,
          ),
        )
      }
    }
  }
  temple(0, 0, 0, 0.79)
  for (const k of [-1, 1]) {
    temple(k * 6.4, -0.16, -2, 0.62)
    temple(k * 11.5, -1.27, -2, 0.77)
  }
  return (t: number) => {
    root.position.y = 3.26 + 0.109 * Math.sin(0.56 * t) + 0.059 * Math.cos(0.89 * t)
    root.rotation.y = 0.086 * Math.sin(0.201 * t)
    birds.forEach(({ bird, wings }, i) => {
      bird.position.x = ((t * 0.95 + 19 + i * 0.47) % 32) - 16
      bird.position.y = 1.64 + 0.57 * Math.sin(i * 3.8) + 0.27 * Math.sin(t * 0.46 + i) + 0.09 * i
      bird.position.z = 1.7 + Math.cos(i)
      wings.forEach((wing, j) => {
        const angle = 0.58 * Math.sin(t * (4.2 + i * 0.14) + i * 7)
        wing.rotation.z = (j ? 1 : -1) * angle
        wing.position.y = 0.116 * Math.sin(angle)
      })
    })
    peaks.forEach((peak, i) => {
      peak.position.x = (i - 8) * 1.87 + 0.63 * Math.sin(t * 0.24 + i)
    })
    flags.forEach((flag, i) => {
      flag.rotation.y = 0.45 * Math.sin(3.31 * t + i) + 0.24 * Math.cos(t * 5.17 + i)
      flag.rotation.z = -0.14 + 0.05 * Math.sin(t * 2.6 + i)
    })
    falls.forEach((fall, i) => {
      fall.scale.y = 4.8 + 0.84 * Math.sin(3.62 * t + i * 6.74)
      fall.position.y = -fall.scale.y * 0.5
    })
  }
}
