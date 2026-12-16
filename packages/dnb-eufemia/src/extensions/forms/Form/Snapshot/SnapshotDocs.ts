import type { PropertiesTableProps } from '../../../../shared/types'

export const SnapshotProperties: PropertiesTableProps = {
  name: {
    doc: 'A unique name for the sliced snapshot area.',
    type: 'string',
    status: 'required',
  },
  children: {
    doc: 'The content with the fields that belong to the snapshot area.',
    type: 'React.ReactNode',
    status: 'required',
  },
}
