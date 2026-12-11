/**
 * Algolia record helpers for the portal search index.
 *
 * Kept as plain JS so Node can import it directly without a TypeScript
 * build step.
 */

export const excludedSlugPartials = [
  'web/releases-and-upgrades/versions/',
  'EUFEMIA_CHANGELOG',
]

export function shouldIncludeInAlgolia({
  slug,
  draft = undefined,
  route = undefined,
}) {
  return (
    !slug.includes('not_in_use') &&
    !slug.split('/').includes('visual-tests') &&
    !excludedSlugPartials.some((partial) => slug.includes(partial)) &&
    draft !== true &&
    route !== false
  )
}

/**
 * Sync records into the live index in place. Stale records are deleted
 * before new ones are saved, so the record count never exceeds the larger
 * of the old and new record sets and stays within the plan quota.
 */
export async function replaceAlgoliaRecords(
  client,
  indexName,
  records,
  settings
) {
  const index = client.initIndex(indexName)
  const objectIDs = new Set(records.map(({ objectID }) => objectID))
  const staleObjectIDs = []

  try {
    await index.browseObjects({
      attributesToRetrieve: ['objectID'],
      batch: (hits) => {
        for (const { objectID } of hits) {
          if (!objectIDs.has(objectID)) {
            staleObjectIDs.push(objectID)
          }
        }
      },
    })
  } catch (error) {
    if (error?.status !== 404) {
      throw error
    }
  }

  if (staleObjectIDs.length > 0) {
    await index.deleteObjects(staleObjectIDs).wait()
  }

  await index.setSettings(settings).wait()

  // Algolia strips HTML-like text from snippets, including component names.
  return await index
    .saveObjects(
      records.map((record) => ({
        ...record,
        content: record.content
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;'),
      }))
    )
    .wait()
}
