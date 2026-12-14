// Hands a generated file straight to the browser's download.
const saveBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Packs each mail's raw source as <id>.eml into one zip and downloads it.
export const downloadMailsZip = async (mails, name) => {
    const { default: JSZip } = await import('jszip')
    const zip = new JSZip()
    for (const mail of mails) zip.file(`${mail.id}.eml`, mail.raw || '')
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    saveBlob(await zip.generateAsync({ type: 'blob' }), `${name}-${stamp}.zip`)
}
