// SVGO 4 settings for traced artwork.
export default {
  multipass: true, // repeat until the file stops shrinking
  floatPrecision: 1, // a tenth of a pixel is too small to see
  plugins: [
    "preset-default",
    "removeDimensions", // the page's CSS sets the size
  ],
}
