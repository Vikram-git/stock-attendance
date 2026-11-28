import { BAKERY_NAME } from './supabase'

const FONT_FILES = [
  { file: 'Marcellus-Regular.ttf', url: '/brand/fonts/Marcellus-Regular.ttf', family: 'Marcellus', style: 'normal' },
  { file: 'MeaCulpa-Regular.ttf', url: '/brand/fonts/MeaCulpa-Regular.ttf', family: 'MeaCulpa', style: 'normal' },
  { file: 'Outfit-Regular.ttf', url: '/brand/fonts/Outfit-Regular.ttf', family: 'Outfit', style: 'normal' },
  { file: 'Outfit-SemiBold.ttf', url: '/brand/fonts/Outfit-SemiBold.ttf', family: 'Outfit', style: 'bold' },
]

let brandAssetsPromise = null
const registeredDocs = new WeakSet()

async function toBase64(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to load ${url}`)
  const buf = await res.arrayBuffer()
  const bytes = new Uint8Array(buf)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

async function toDataUrl(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to load ${url}`)
  const blob = await res.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

async function loadBrandAssets() {
  if (!brandAssetsPromise) {
    brandAssetsPromise = (async () => {
      const [logoDataUrl, ...fonts] = await Promise.all([
        toDataUrl('/brand/logo-round-light.png'),
        ...FONT_FILES.map(async (f) => ({ ...f, base64: await toBase64(f.url) })),
      ])
      return { logoDataUrl, fonts }
    })()
  }
  return brandAssetsPromise
}

/** Load logo + brand fonts once, register on the given jsPDF doc. */
export async function ensurePdfBrand(doc) {
  const assets = await loadBrandAssets()
  if (!registeredDocs.has(doc)) {
    for (const f of assets.fonts) {
      doc.addFileToVFS(f.file, f.base64)
      doc.addFont(f.file, f.family, f.style)
    }
    registeredDocs.add(doc)
  }
  return assets
}

/**
 * Draw La Patisserie Madras header with logo + brand fonts.
 * Returns Y position below the header for content start.
 */
export async function drawBrandHeader(doc, { title = 'Report', bakeryName = BAKERY_NAME } = {}) {
  const { logoDataUrl } = await ensurePdfBrand(doc)
  const pageWidth = doc.internal.pageSize.getWidth()
  const headerH = 36

  doc.setFillColor(43, 28, 32)
  doc.rect(0, 0, pageWidth, headerH, 'F')

  doc.setFillColor(0, 0, 0)
  doc.rect(0, headerH - 1.2, pageWidth, 1.2, 'F')

  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', 10, 6, 24, 24)
    } catch {
      // ignore image failures
    }
  }

  doc.setFont('MeaCulpa', 'normal')
  doc.setFontSize(18)
  doc.setTextColor(255, 252, 247)
  doc.text('La Patisserie', 38, 15)

  doc.setFont('Marcellus', 'normal')
  doc.setFontSize(11)
  doc.setTextColor(255, 252, 247)
  const name = String(bakeryName || BAKERY_NAME)
  const sub = /madras/i.test(name) ? 'MADRAS' : name.toUpperCase()
  doc.text(sub, 38, 24)

  doc.setFont('Outfit', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(255, 252, 247)
  doc.text(title, pageWidth - 12, 20, { align: 'right' })

  return headerH + 8
}

export function pdfBodyFont(doc, { size = 10, bold = false, color = [43, 28, 32] } = {}) {
  doc.setFont('Outfit', bold ? 'bold' : 'normal')
  doc.setFontSize(size)
  doc.setTextColor(...color)
}

export function pdfTableStyles(extra = {}) {
  return {
    styles: {
      font: 'Outfit',
      fontStyle: 'normal',
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [43, 28, 32],
      ...(extra.styles || {}),
    },
    headStyles: {
      font: 'Outfit',
      fontStyle: 'bold',
      fillColor: [43, 28, 32],
      textColor: [255, 252, 247],
      ...(extra.headStyles || {}),
    },
    alternateRowStyles: { fillColor: [253, 228, 234], ...(extra.alternateRowStyles || {}) },
    ...Object.fromEntries(
      Object.entries(extra).filter(([k]) => !['styles', 'headStyles', 'alternateRowStyles'].includes(k))
    ),
  }
}

export function drawPageFooter(doc) {
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i)
    doc.setFont('Outfit', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(154, 127, 134)
    doc.text(
      `${BAKERY_NAME}  ·  Page ${i} of ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    )
  }
}
