import path from 'path'
import { findPropertiesDocsProblems } from '../checkPropertiesDocs'

const fixture = path.join(__dirname, 'fixtures/checkPropertiesDocs')
const options = {
  tsconfigPath: path.join(fixture, 'tsconfig.json'),
  srcDir: path.join(fixture, 'src'),
}

describe('findPropertiesDocsProblems', () => {
  it('reports props that are undocumented, stale or have no type', async () => {
    expect(
      await findPropertiesDocsProblems({ ...options, overrides: {} })
    ).toEqual([
      'button/ButtonDocs.ts: "stale" is documented in ButtonProperties or ButtonEvents, but ButtonProps has no such prop. Remove it, or set it to undefined when it comes from a spread.',
      'button/ButtonDocs.ts: "undocumented" in ButtonProps is not documented in ButtonProperties or ButtonEvents. Document it, tag it @internal, or set it to undefined in the docs.',
      'hook/hookDocs.ts: found no UseThingProps type for UseThingProperties. Name the props type UseThingProps, or add it to PROPS_TYPE_OVERRIDES in scripts/tools/checkPropertiesDocs.ts.',
      'input/InputSearchDocs.ts: "skeleton" in InputSearchProps is not documented in InputSearchProperties. Document it, tag it @internal, or set it to undefined in the docs.',
    ])
  })

  it('checks a docs export against the type given in an override', async () => {
    expect(
      await findPropertiesDocsProblems({
        ...options,
        overrides: {
          'hook/hookDocs.ts#UseThing': 'input/Input.ts#InputSearchProps',
          'button/ButtonDocs.ts#Missing': null,
        },
      })
    ).toEqual([
      'PROPS_TYPE_OVERRIDES: "button/ButtonDocs.ts#Missing" matches no docs export.',
      'button/ButtonDocs.ts: "stale" is documented in ButtonProperties or ButtonEvents, but ButtonProps has no such prop. Remove it, or set it to undefined when it comes from a spread.',
      'button/ButtonDocs.ts: "undocumented" in ButtonProps is not documented in ButtonProperties or ButtonEvents. Document it, tag it @internal, or set it to undefined in the docs.',
      'hook/hookDocs.ts: "icon" in InputSearchProps is not documented in UseThingProperties. Document it, tag it @internal, or set it to undefined in the docs.',
      'hook/hookDocs.ts: "skeleton" in InputSearchProps is not documented in UseThingProperties. Document it, tag it @internal, or set it to undefined in the docs.',
      'input/InputSearchDocs.ts: "skeleton" in InputSearchProps is not documented in InputSearchProperties. Document it, tag it @internal, or set it to undefined in the docs.',
    ])
  })
})
