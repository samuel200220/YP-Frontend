type Rgb = [number, number, number]

function parseHexColor(hex: string): Rgb {
  const normalized = hex.replace(/^#/, '')
  if (!/^[\da-f]{6}$/i.test(normalized)) {
    throw new Error(`Couleur hexadécimale invalide : ${hex}`)
  }

  return [0, 2, 4].map((offset) => Number.parseInt(normalized.slice(offset, offset + 2), 16) / 255) as Rgb
}

function srgbToLinear(value: number): number {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function linearToSrgb(value: number): number {
  const clamped = Math.max(0, Math.min(1, value))
  return clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * clamped ** (1 / 2.4) - 0.055
}

function reflectanceToKubelkaMunk(reflectance: number): number {
  const safeReflectance = Math.max(0.001, Math.min(0.999, reflectance))
  return ((1 - safeReflectance) ** 2) / (2 * safeReflectance)
}

function kubelkaMunkToReflectance(value: number): number {
  return 1 + value - Math.sqrt(value ** 2 + 2 * value)
}

/**
 * Approximate a pigment mix with the Kubelka–Munk K/S model per linear-RGB channel.
 * A real pigment-accurate result requires measured spectral reflectance curves.
 * `ratio` is the proportion of color B; 0 returns A and 1 returns B.
 */
export function mixColorsKubelkaMunk(colorA: string, colorB: string, ratio = 0.5): string {
  const proportionB = Math.max(0, Math.min(1, ratio))
  const normalizedA = `#${colorA.replace(/^#/, '').toLowerCase()}`
  const normalizedB = `#${colorB.replace(/^#/, '').toLowerCase()}`
  if (proportionB === 0 || normalizedA === normalizedB) {
    parseHexColor(colorA)
    return normalizedA
  }
  if (proportionB === 1) {
    parseHexColor(colorB)
    return normalizedB
  }

  const rgbA = parseHexColor(colorA).map(srgbToLinear) as Rgb
  const rgbB = parseHexColor(colorB).map(srgbToLinear) as Rgb

  const mixed = rgbA.map((channelA, index) => {
    const ksA = reflectanceToKubelkaMunk(channelA)
    const ksB = reflectanceToKubelkaMunk(rgbB[index])
    const mixedKs = ksA * (1 - proportionB) + ksB * proportionB
    return Math.round(linearToSrgb(kubelkaMunkToReflectance(mixedKs)) * 255)
  })

  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}
/** Melange de plusieurs pigments dosés en parts (moyenne ponderee des K/S par canal). */
export function mixPigments(pigments: { color: string; parts: number }[]): string {
  const total = pigments.reduce((sum, p) => sum + p.parts, 0)
  if (total <= 0) throw new Error('Aucun pigment à mélanger')

  const mixedKs = [0, 0, 0]
  for (const { color, parts } of pigments) {
    parseHexColor(color).map(srgbToLinear).forEach((channel, index) => {
      mixedKs[index] += reflectanceToKubelkaMunk(channel) * (parts / total)
    })
  }

  const channels = mixedKs.map((ks) => Math.round(linearToSrgb(kubelkaMunkToReflectance(ks)) * 255))
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}
