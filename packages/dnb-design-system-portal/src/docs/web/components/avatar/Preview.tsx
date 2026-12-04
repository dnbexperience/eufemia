import { Avatar } from '@dnb/eufemia/src'
import { AvatarProperties } from '@dnb/eufemia/src/components/avatar/AvatarDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Avatar"
      components={{ 'Avatar.Group': Avatar.Group, Avatar }}
      initialValues={{
        children: 'Ada Nordmann',
        size: 'medium',
        variant: 'primary',
        skeleton: false,
      }}
      properties={AvatarProperties}
    >
      <Avatar.Group label="Team members">
        <Avatar />
      </Avatar.Group>
    </DemoPreview>
  )
}
