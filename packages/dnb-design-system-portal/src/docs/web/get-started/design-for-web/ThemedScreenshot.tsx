import { Img } from '@dnb/eufemia/src'
import styles from './ThemedScreenshot.module.scss'

type ThemedScreenshotProps = {
  light: string
  dark: string
  width: number
  height: number
  alt: string
  caption: string
}

/**
 * Shows the light or dark screenshot to match the active portal color scheme.
 */
export default function ThemedScreenshot({
  light,
  dark,
  ...props
}: ThemedScreenshotProps) {
  return (
    <>
      <Img
        {...props}
        src={light}
        className={`${styles.screenshotStyle} ${styles.lightStyle}`}
        style={{ height: 'auto' }}
        bottom="large"
      />
      <Img
        {...props}
        src={dark}
        className={`${styles.screenshotStyle} ${styles.darkStyle}`}
        style={{ height: 'auto' }}
        bottom="large"
      />
    </>
  )
}
