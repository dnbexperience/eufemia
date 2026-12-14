import { useContext } from 'react'
import { UploadContext } from './UploadContext'
import FormStatus from '../FormStatus'
import useUpload from './useUpload'
import HeightAnimation from '../height-animation/HeightAnimation'

const UploadStatus = () => {
  const context = useContext(UploadContext)

  const { id, filesAmountLimit, errorAmountLimit, allowDuplicates } =
    context
  const { internalFiles } = useUpload(id)
  const keptFiles = allowDuplicates
    ? internalFiles
    : internalFiles.filter(({ exists }) => !exists)
  const open = keptFiles.length > filesAmountLimit

  return (
    <HeightAnimation
      open={open}
      delay={
        500 /* delay the animation to avoid flickering while each file animates */
      }
    >
      <FormStatus state="warning" shellSpace={{ top: 'small' }} stretch>
        {String(errorAmountLimit).replace(
          '%amount',
          String(filesAmountLimit)
        )}
      </FormStatus>
    </HeightAnimation>
  )
}

export default UploadStatus
