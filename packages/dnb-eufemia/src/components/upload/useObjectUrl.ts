import { useState } from 'react'
import useIsomorphicLayoutEffect from '../../shared/helpers/useIsomorphicLayoutEffect'

// Types a browser displays without running script. Other files, such as HTML
// or SVG, would run their script in the page's origin if opened from a blob URL.
const INERT_TYPES =
  /^(application\/pdf|image\/(png|jpeg|gif|webp|avif|bmp)|text\/plain)$/i

export function canOpenInBrowser(file?: File) {
  return INERT_TYPES.test(file?.type ?? '')
}

// Created after mount, so server-rendered HTML hydrates without a mismatch
export default function useObjectUrl(file?: File) {
  const [url, setUrl] = useState<string>(null)

  useIsomorphicLayoutEffect(() => {
    if (!(file?.size > 0)) {
      return undefined // stop here
    }

    const objectUrl = URL.createObjectURL(
      canOpenInBrowser(file)
        ? file
        : new Blob([file], { type: 'application/octet-stream' })
    )
    setUrl(objectUrl)

    return () => {
      URL.revokeObjectURL(objectUrl)
      setUrl(null)
    }
  }, [file])

  return url
}
