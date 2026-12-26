// Audio is embedded in the single HTML. Keep the conversion as a typed
// array end to end, avoiding a boxed JS number for each byte of music.
export function audioBytes(source) {
  const encoded = source.slice(source.indexOf(',') + 1)
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(encoded)
  const binary = atob(encoded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}
export const decodeTrack = (ctx, source) => ctx.decodeAudioData(audioBytes(source).buffer)
