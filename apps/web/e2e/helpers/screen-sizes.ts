/**
 * Common screen sizes, from a small phone to a big monitor, upright and
 * sideways. Used wherever a screen must work at every size.
 */
export const screenSizes = [
  { width: 320, height: 568 }, // small phone
  { width: 390, height: 844 }, // phone
  { width: 768, height: 1024 }, // tablet, upright
  { width: 844, height: 390 }, // phone, sideways
  { width: 1024, height: 500 }, // short laptop window
  { width: 1024, height: 768 }, // tablet, sideways
  { width: 1280, height: 800 }, // laptop
  { width: 1366, height: 625 }, // laptop with browser bars
  { width: 1920, height: 1080 }, // desktop monitor
] as const
