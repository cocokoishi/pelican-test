// A compact image-only PDF: each view is a JPEG XObject, so Chinese lettering
// prints exactly like the canvas even on devices lacking the original fonts.
const text = new TextEncoder()
function writer(count) {
  const parts = [],
    offsets = [0]
  let bytes = 0
  function append(v) {
    const data = typeof v === 'string' ? text.encode(v) : v
    parts.push(data)
    bytes += data.byteLength
  }
  function object(id, body, stream = null) {
    offsets[id] = bytes
    append(id + ' 0 obj\n')
    if (stream) {
      append('<< ' + body + ' /Length ' + stream.byteLength + ' >>\nstream\n')
      append(stream)
      append('\nendstream\n')
    } else append('<< ' + body + ' >>\n')
    append('endobj\n')
  }
  append('%PDF-1.4\n')
  append(new Uint8Array([37, 195, 235, 221, 237, 10]))
  object(1, '/Type /Catalog /Pages 2 0 R /PageMode /UseNone')
  const pageNumber = (i) => 3 + 3 * i
  object(
    2,
    '/Type /Pages /Count ' +
      count +
      ' /Kids [' +
      Array.from({ length: count }, (_, i) => pageNumber(i) + ' 0 R').join(' ') +
      ']',
  )
  function add(index, w, h, image) {
    const n = pageNumber(index)
    const height = 525,
      width = Math.round((w * height) / h)
    object(
      n,
      '/Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
        width +
        ' ' +
        height +
        '] /Resources << /XObject << /Art ' +
        (n + 2) +
        ' 0 R >> >> /Contents ' +
        (n + 1) +
        ' 0 R',
    )
    object(n + 1, '', text.encode('q\n' + width + ' 0 0 ' + height + ' 0 0 cm\n/Art Do\nQ'))
    object(
      n + 2,
      '/Type /XObject /Subtype /Image /Width ' +
        w +
        ' /Height ' +
        h +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',
      image,
    )
  }
  function finish() {
    const start = bytes
    append('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n')
    for (const v of offsets.slice(1)) append(String(v).padStart(10, '0') + ' 00000 n \n')
    append('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n')
    return new Blob(parts, { type: 'application/pdf' })
  }
  return { add, finish }
}
export const jpeg = (canvas) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (data) => (data ? resolve(data) : reject(Error('Image output failed'))),
      'image/jpeg',
      0.925,
    )
  })
export async function documentFile(render, progress, cancelled) {
  const total = 26,
    book = writer(total)
  for (let i = 0; i < total; i++) {
    if (cancelled()) return null
    progress(i + 1, total)
    const canvas = await render(i)
    const data = await jpeg(canvas)
    book.add(i, canvas.width, canvas.height, new Uint8Array(await data.arrayBuffer()))
    canvas.width = canvas.height = 1
  }
  return book.finish()
}
