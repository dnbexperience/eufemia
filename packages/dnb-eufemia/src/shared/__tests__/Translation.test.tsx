import { render } from '@testing-library/react'
import Translation, { mergeTranslations } from '../Translation'
import { spyOnEufemiaWarn } from '../../core/test-utils/testSetup'

import Context from '../Context'
import Provider from '../Provider'
import { icu } from '../icuFormatMessage'

import nbNO from '../locales/nb-NO'
import enGB from '../locales/en-GB'

const givenNbNO = '{foo} ({bar} av {max})'
const givenEnGB = '{foo} ({bar} of {max})'
const expectedNbNO = 'foo (bar av max)'

describe('flatten translations', () => {
  const nbNO = {
    'Modal.closeTitle': 'Steng',
    'other.string': givenNbNO,
  }
  const enGB = {
    'Modal.closeTitle': 'Close',
    'other.string': givenEnGB,
  }
  const translations = {
    'nb-NO': nbNO,
    'en-GB': enGB,
  }

  it('should return requested string inside render', () => {
    render(
      <Provider translations={translations}>
        <output className="Translation">
          <Translation id="other.string" foo="foo" bar="bar" max="max" />
        </output>

        <output className="TranslationIdAsChildren">
          <Translation foo="foo" bar="bar" max="max">
            other.string
          </Translation>
        </output>
      </Provider>
    )

    expect(document.querySelector('.Translation').textContent).toBe(
      expectedNbNO
    )
    expect(
      document.querySelector('.TranslationIdAsChildren').textContent
    ).toBe(expectedNbNO)
  })

  it('should return given id if nothing found', () => {
    const log = spyOnEufemiaWarn()
    const id = 'invalid.id'
    render(
      <Provider translations={translations}>
        <output className="invalid">
          <Translation id={id} />
        </output>
      </Provider>
    )

    expect(document.querySelector('.invalid').textContent).toBe(id)
    expect(log).toHaveBeenCalledWith(
      expect.anything(),
      expect.stringContaining(
        'Could not resolve translation key "invalid.id"'
      )
    )

    log.mockRestore()
  })
})

describe('context.getTranslation', () => {
  const MagicContext = (props) => {
    return (
      <Context.Consumer>
        {(context) => {
          const title = context.getTranslation(props).HelpButton.title
          const otherString =
            context.getTranslation(props).HelpButton?.['other']?.string
          return (
            <>
              <p className="locale">{context.locale}</p>
              <p className="title">{title}</p>
              <p className="other-string">{otherString}</p>
            </>
          )
        }}
      </Context.Consumer>
    )
  }

  it('should react on new lang prop', () => {
    const { rerender } = render(<MagicContext />)

    expect(document.querySelector('p.title').textContent).toBe(
      nbNO['nb-NO'].HelpButton.title
    )
    expect(document.querySelector('p.locale').textContent).toBe('nb-NO')

    rerender(<MagicContext lang="en-GB" />)

    expect(document.querySelector('p.title').textContent).toBe(
      enGB['en-GB'].HelpButton.title
    )

    // locale should not be changed
    expect(document.querySelector('p.locale').textContent).not.toBe(
      'en-GB'
    )
    expect(document.querySelector('p.locale').textContent).toBe('nb-NO')
  })

  it('should react on new lang prop and return other.string', () => {
    const nbNO = {
      'Modal.closeTitle': 'Steng',
      'HelpButton.other.string': givenNbNO,
    }
    const enGB = {
      'Modal.closeTitle': 'Close',
      'HelpButton.other.string': givenEnGB,
    }
    const translations = {
      'nb-NO': nbNO,
      'en-GB': enGB,
    }

    const { rerender } = render(
      <Provider translations={translations}>
        <MagicContext />
      </Provider>
    )

    expect(document.querySelector('p.other-string').textContent).toBe(
      givenNbNO
    )

    rerender(
      <Provider translations={translations}>
        <MagicContext lang="en-GB" />
      </Provider>
    )

    expect(document.querySelector('p.other-string').textContent).toBe(
      givenEnGB
    )
  })
})

describe('Translation', () => {
  it('should support translations as a function', () => {
    const translations = {
      'nb-NO': { my: { string: 'streng {foo}' } },
      'en-GB': { my: { string: 'string {foo}' } },
    }
    type TranslationType = (typeof translations)[keyof typeof translations]

    const { rerender } = render(
      <Provider translations={translations}>
        <Translation<TranslationType> id={(t) => t.my.string} foo="bar" />
      </Provider>
    )

    expect(document.body.textContent).toBe('streng bar')

    rerender(
      <Provider locale="en-GB" translations={translations}>
        <Translation<TranslationType>
          id={(t) => t.my.string}
          foo={() => 'baz'}
        />
      </Provider>
    )

    expect(document.body.textContent).toBe('string baz')
  })

  it('should support withTypes factory to keep types', () => {
    const translations = {
      'nb-NO': { my: { string: 'streng {foo}' } },
      'en-GB': { my: { string: 'string {foo}' } },
    }
    type T = (typeof translations)[keyof typeof translations]
    const TComp = Translation.withTypes<T>()

    const { rerender } = render(
      <Provider translations={translations}>
        <TComp id={(t) => t.my.string} foo="bar" />
      </Provider>
    )

    expect(document.body.textContent).toBe('streng bar')

    rerender(
      <Provider locale="en-GB" translations={translations}>
        <TComp id={(t) => t.my.string} foo={() => 'baz'} />
      </Provider>
    )

    expect(document.body.textContent).toBe('string baz')
  })

  it('should render with formatting (br, strong, em, code, link)', () => {
    const translations = {
      'nb-NO': {
        my: {
          msg: '**Bold** and _Italic_ with `code`, link to [Site](https://example.com){br}next line',
        },
      },
    }

    type TranslationType = (typeof translations)[keyof typeof translations]

    const { container } = render(
      <Provider translations={translations}>
        <output>
          <Translation<TranslationType> id={(t) => t.my.msg} />
        </output>
      </Provider>
    )

    expect(container.querySelector('output')).toMatchInlineSnapshot(`
      <output>
        <strong>
          Bold
        </strong>
         and 
        <em>
          Italic
        </em>
         with 
        <code
          class="dnb-code"
        >
          code
        </code>
        , link to 
        <a
          class="dnb-anchor dnb-anchor--was-node dnb-a"
          href="https://example.com"
          rel="noopener noreferrer"
        >
          Site
        </a>
        <br />
        next line
      </output>
    `)
  })

  describe('valuesAsText', () => {
    const translations = {
      'nb-NO': {
        msg: '**Message** from {name}: {note}',
      },
    }
    const name = '[click](https://example.com)'
    const note = '**x** _y_ `z` https://example.com{br}'

    it('should apply formatting to values by default', () => {
      render(
        <Provider translations={translations}>
          <output>
            <Translation id="msg" name={name} note={note} />
          </output>
        </Provider>
      )

      const output = document.querySelector('output')
      expect(output.querySelectorAll('a')).toHaveLength(2)
      expect(output.querySelectorAll('strong')).toHaveLength(2)
    })

    it('should render values as plain text while keeping template formatting', () => {
      render(
        <Provider translations={translations}>
          <output>
            <Translation id="msg" name={name} note={note} valuesAsText />
          </output>
        </Provider>
      )

      const output = document.querySelector('output')
      expect(output.textContent).toBe(`Message from ${name}: ${note}`)
      expect(output.querySelectorAll('strong')).toHaveLength(1)
      expect(output.querySelector('strong').textContent).toBe('Message')
      expect(output.querySelector('a')).toBeNull()
      expect(output.querySelector('em')).toBeNull()
      expect(output.querySelector('code')).toBeNull()
      expect(output.querySelector('br')).toBeNull()
    })

    it('should support multiple and repeated placeholders', () => {
      render(
        <Provider
          translations={{
            'nb-NO': { msg: '{a} and **{b}**, then {a} again' },
          }}
        >
          <output>
            <Translation id="msg" a="**a**" b="_b_" valuesAsText />
          </output>
        </Provider>
      )

      const output = document.querySelector('output')
      expect(output.textContent).toBe('**a** and _b_, then **a** again')
      expect(output.querySelector('strong').textContent).toBe('_b_')
      expect(output.querySelector('em')).toBeNull()
    })

    it('should render values inside template links as text', () => {
      render(
        <Provider
          translations={{
            'nb-NO': {
              msg: '[{label}](https://example.com/{path}) or https://example.com/{path}',
            },
          }}
        >
          <output>
            <Translation
              id="msg"
              label="**label**"
              path="page"
              valuesAsText
            />
          </output>
        </Provider>
      )

      const links = document.querySelectorAll('output a')
      expect(links).toHaveLength(2)
      expect(links[0].getAttribute('href')).toBe(
        'https://example.com/page'
      )
      expect(links[0].textContent).toBe('**label**')
      expect(links[1].getAttribute('href')).toBe(
        'https://example.com/page'
      )
      expect(links[1].textContent).toBe('https://example.com/page')
      expect(document.querySelector('output strong')).toBeNull()
    })

    it('should render values that look like internal placeholders as text', () => {
      const tokenLike = 'x\uE000\uE0010\uE000x x\uE000\uE0011\uE000x'

      render(
        <Provider translations={{ 'nb-NO': { msg: '{a} - {b}' } }}>
          <output>
            <Translation id="msg" a={tokenLike} b="**b**" valuesAsText />
          </output>
        </Provider>
      )

      expect(document.querySelector('output').textContent).toBe(
        `${tokenLike} - **b**`
      )
    })

    it('should support value functions and tag handlers', () => {
      render(
        <Provider
          translations={{ 'nb-NO': { msg: '<b>{name}</b> wrote {note}' } }}
        >
          <output>
            <Translation
              id="msg"
              name={() => '**name**'}
              note="[note](https://example.com)"
              b={(content) => <b title={content}>{content}</b>}
              valuesAsText
            />
          </output>
        </Provider>
      )

      const output = document.querySelector('output')
      expect(output.textContent).toBe(
        '**name** wrote [note](https://example.com)'
      )
      expect(output.querySelector('b').textContent).toBe('**name**')
      expect(output.querySelector('b').getAttribute('title')).toBe(
        '**name**'
      )
      expect(output.querySelector('a')).toBeNull()
    })

    it('should support ICU messages', () => {
      render(
        <Provider
          messageFormatter={icu}
          locale="en-GB"
          translations={{
            'en-GB': {
              msg: '**{name}** {kind, select, gift {sent you a gift} other {sent you a message}}: {count, plural, one {# item} other {# items}} {note}',
            },
          }}
        >
          <output>
            <Translation
              id="msg"
              name="_name_"
              kind="gift"
              count={2}
              note="https://example.com"
              valuesAsText
            />
          </output>
        </Provider>
      )

      const output = document.querySelector('output')
      expect(output.textContent).toBe(
        '_name_ sent you a gift: 2 items https://example.com'
      )
      expect(output.querySelector('strong').textContent).toBe('_name_')
      expect(output.querySelector('em')).toBeNull()
      expect(output.querySelector('a')).toBeNull()
    })

    it('should support valuesAsText on Provider', () => {
      const { rerender } = render(
        <Provider
          translations={translations}
          Translation={{ valuesAsText: true }}
        >
          <output>
            <Translation id="msg" name={name} note={note} />
          </output>
        </Provider>
      )

      expect(document.querySelector('output a')).toBeNull()

      rerender(
        <Provider
          translations={translations}
          Translation={{ valuesAsText: true }}
        >
          <output>
            <Translation
              id="msg"
              name={name}
              note={note}
              valuesAsText={false}
            />
          </output>
        </Provider>
      )

      expect(document.querySelectorAll('output a')).toHaveLength(2)
    })
  })
})

describe('mergeTranslations', () => {
  it('should merge translations given as objects', () => {
    const nbNO = {
      'nb-NO': { my: { string: 'streng {foo}' } },
    }
    const enGB = {
      'en-GB': { my: { string: 'string {foo}' } },
    }
    const enGB_expected = {
      'en-GB': {
        my: { string: 'use this string here {foo}' },
        foo: 'bar',
      },
    }

    const translations = mergeTranslations(nbNO, enGB, enGB_expected)

    expect(translations).toEqual({
      'en-GB': {
        foo: 'bar',
        my: {
          string: 'use this string here {foo}',
        },
      },
      'nb-NO': {
        my: {
          string: 'streng {foo}',
        },
      },
    })
  })

  it('should merge translations and preserve arrays as arrays', () => {
    const nbNO = {
      'nb-NO': { my: { list: ['y'] } },
    }
    const nbNO_exp = {
      'nb-NO': { my: { list: ['b'] } },
    }
    const enGB = {
      'en-GB': { my: { list: ['x'] } },
    }
    const result = mergeTranslations(nbNO, enGB, nbNO_exp)

    expect(result).toEqual({
      'en-GB': { my: { list: ['x'] } },
      'nb-NO': { my: { list: ['y', 'b'] } },
    })
  })

  it('should merge translations given as objects with same keys', () => {
    const enGB = {
      'en-GB': {
        my: {
          keepme: 'use this string here',
          subkey: { string: 'string {foo}' },
        },
        foo: 'foo',
      },
    }
    const enGB_expected = {
      'en-GB': {
        my: { subkey: { string: 'use this string here {foo}' } },
        bar: 'bar',
      },
    }

    const translations = mergeTranslations(enGB, enGB_expected)

    expect(translations).toEqual({
      'en-GB': {
        foo: 'foo',
        bar: 'bar',
        my: {
          keepme: 'use this string here',
          subkey: { string: 'use this string here {foo}' },
        },
      },
    })
  })

  it('should merge translations given flatten translations', () => {
    const nbNO = {
      'nb-NO': {
        'Modal.closeTitle': 'Steng',
        'HelpButton.other.string': givenNbNO,
      },
    }
    const enGB = {
      'en-GB': {
        'Modal.closeTitle': 'Close',
        'HelpButton.other.string': givenEnGB,
      },
    }
    const enGB_expected = {
      'en-GB': {
        foo: 'bar',
        'Modal.closeTitle': 'Close',
        'HelpButton.other.string': 'use this string here {foo}',
      },
    }

    const translations = mergeTranslations(nbNO, enGB, enGB_expected)

    expect(translations).toEqual({
      'en-GB': {
        foo: 'bar',
        'HelpButton.other.string': 'use this string here {foo}',
        'Modal.closeTitle': 'Close',
      },
      'nb-NO': {
        'HelpButton.other.string': '{foo} ({bar} av {max})',
        'Modal.closeTitle': 'Steng',
      },
    })
  })
})
