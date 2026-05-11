const PDF_EXPORT_ENDPOINT = '/api/export-pdf'

type PdfExportPayload = {
  title: string
  html: string
  styles: string
  baseHref: string
}

function buildPreviewHeaders() {
  return {
    'Content-Type': 'application/json',
    'X-Preview-Origin': window.location.origin,
  }
}

async function readErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as { error?: string }
    return payload.error || `PDF export failed with status ${response.status}`
  } catch {
    return `PDF export failed with status ${response.status}`
  }
}

function triggerFileDownload(blob: Blob, filename: string) {
  const blobUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = blobUrl
  link.download = filename
  link.click()

  URL.revokeObjectURL(blobUrl)
}

export async function exportResumePdf(payload: PdfExportPayload) {
  const response = await fetch(PDF_EXPORT_ENDPOINT, {
    method: 'POST',
    headers: buildPreviewHeaders(),
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  const pdfBlob = await response.blob()
  triggerFileDownload(pdfBlob, `${payload.title}.pdf`)
}
