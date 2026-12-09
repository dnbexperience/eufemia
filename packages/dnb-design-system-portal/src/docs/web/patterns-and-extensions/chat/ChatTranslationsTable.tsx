import { mergeTranslations } from '@dnb/eufemia/src/shared'
import nbNO from '@dnb/eufemia/src/extensions/chat/constants/locales/nb-NO'
import enGB from '@dnb/eufemia/src/extensions/chat/constants/locales/en-GB'
import svSE from '@dnb/eufemia/src/extensions/chat/constants/locales/sv-SE'
import daDK from '@dnb/eufemia/src/extensions/chat/constants/locales/da-DK'
import TranslationsTable from '../../../../shared/parts/TranslationsTable'

const source = mergeTranslations(nbNO, enGB, svSE, daDK)

export default function ChatTranslationsTable({
  keys,
}: {
  keys: Array<string>
}) {
  return (
    <TranslationsTable
      localeKey={keys.map((key) => `Chat.${key}`)}
      source={source}
    />
  )
}
