const PDF_EXPORT_ENDPOINT = '/api/export-pdf'

type PdfExportPayload = {
  html: string
  styles: string
  title: string
}

function collectDocumentStyles() {
  return Array.from(document.styleSheets)
    .map((styleSheet) => {
      try {
        return Array.from(styleSheet.cssRules)
          .map((rule) => rule.cssText)
          .join('\n')
      } catch {
        return ''
      }
    })
    .filter(Boolean)
    .join('\n')
}

function triggerFileDownload(blob: Blob, filename: string) {
  const blobUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = blobUrl
  link.download = filename
  link.click()

  URL.revokeObjectURL(blobUrl)
}

export async function exportResumePdf(root: HTMLElement, title: string) {
  const payload: PdfExportPayload = {
    html: root.outerHTML,
    styles: collectDocumentStyles(),
    title,
  }

  const response = await fetch(PDF_EXPORT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(`PDF export failed with status ${response.status}`)
  }

  const pdfBlob = await response.blob()
  triggerFileDownload(pdfBlob, `${title}.pdf`)
}
