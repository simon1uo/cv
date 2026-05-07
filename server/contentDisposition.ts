function toAsciiFilename(filename: string) {
  const normalized = filename
    .replace(/[^\x20-\x7E]+/g, '-')
    .replace(/["\\]/g, '')
    .replace(/[\/:*?<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

  return normalized || 'resume.pdf'
}

export function buildContentDisposition(filename: string) {
  const asciiFallback = toAsciiFilename(filename)
  const encodedFilename = encodeURIComponent(filename)

  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedFilename}`
}
