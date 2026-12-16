import { useState } from 'react'
import AnimatedDigits from '../../fragments/animated-digits/AnimatedDigits'
import hasRtlText from '../../fragments/animated-digits/hasRtlText'

type Props = {
  /**
   * The date that will be formatted. A number is read as a date (like `20250801`) or as a timestamp in milliseconds (like `Date.now()`). A number with up to 8 digits is only read as a date.
   */
  value: string
  timestamp: number
}

export default function AnimatedDate({ value, timestamp }: Props) {
  const [change, setChange] = useState({
    value,
    timestamp,
    previous: value,
    decreasing: false,
  })

  if (change.value !== value || change.timestamp !== timestamp) {
    setChange({
      value,
      timestamp,
      previous: change.timestamp !== timestamp ? change.value : value,
      decreasing: timestamp < change.timestamp,
    })
  }

  // Match digit groups independently so a shorter day cannot shift the year.
  const parts = value.split(/(\p{Nd}+)/u)
  const previousParts = change.previous.split(/(\p{Nd}+)/u)
  // Formatting changes remount this component, so equal counts preserve field order.
  const hasSameParts = parts.length === previousParts.length

  if (hasRtlText(value)) {
    return <>{value}</>
  }

  return (
    <span className="dnb-date-format__animated" dir="ltr">
      <span className="dnb-date-format__animated-text">{value}</span>
      <span
        className="dnb-date-format__animated-visual"
        aria-hidden="true"
      >
        {parts.map((part, index) =>
          index % 2 === 0 ? (
            <span
              key={index}
              className="dnb-date-format__animated-literal"
              data-text={part}
            />
          ) : (
            <AnimatedDigits
              key={index}
              value={part}
              previousValue={hasSameParts ? previousParts[index] : part}
              direction={change.decreasing ? 'down' : 'up'}
              decorative
            />
          )
        )}
      </span>
    </span>
  )
}
