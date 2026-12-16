import type { CSSProperties } from 'react'
import { basicComponents } from '../../../shared/tags'

const MDXCode = basicComponents.code

const swatchWrapperStyle: CSSProperties = {
  alignItems: 'center',
  display: 'inline-flex',
  gap: '0.5rem',
}

const swatchBackdropStyle: CSSProperties = {
  alignItems: 'center',
  backgroundImage:
    'linear-gradient(45deg, #dfe3e6 25%, transparent 25%), linear-gradient(-45deg, #dfe3e6 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #dfe3e6 75%), linear-gradient(-45deg, transparent 75%, #dfe3e6 75%)',
  backgroundPosition: '0 0, 0 0.25rem, 0.25rem -0.25rem, -0.25rem 0',
  backgroundSize: '0.5rem 0.5rem',
  border: '1px solid var(--token-color-stroke-neutral-subtle)',
  borderRadius: 'var(--token-radius-sm)',
  display: 'inline-flex',
  height: '1rem',
  justifyContent: 'center',
  overflow: 'hidden',
  width: '1rem',
}

export default function ColorValue({ value }: { value: string }) {
  if (!value || value === 'n/a') {
    return <MDXCode>{value}</MDXCode>
  }

  return (
    <span style={swatchWrapperStyle}>
      <span aria-hidden style={swatchBackdropStyle}>
        <span
          style={{
            backgroundColor: value,
            display: 'block',
            height: '100%',
            width: '100%',
          }}
        />
      </span>
      <MDXCode>{value}</MDXCode>
    </span>
  )
}
