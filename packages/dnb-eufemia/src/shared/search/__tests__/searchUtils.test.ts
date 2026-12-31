import {
  matchPhrase,
  prepareSearchWords,
  findMatchingWords,
  calculateTotalScore,
  passesNumericTermsCheck,
} from '../searchUtils'

describe('matchPhrase', () => {
  it('matches literal text anywhere and ignores surrounding input spaces', () => {
    expect(matchPhrase('DNB Teknologi (A)', ' nb TEK ')).toBe(true)
    expect(matchPhrase('DNB Teknologi (A)', 'dnb.*tek')).toBe(false)
  })
})

describe('prepareSearchWords', () => {
  it('splits input into search words', () => {
    const result = prepareSearchWords('hello world')
    expect(result.searchWords).toEqual(['hello', 'world'])
  })

  it('handles null value', () => {
    const result = prepareSearchWords(null)
    expect(result.searchWords).toEqual([])
  })

  it('handles empty string', () => {
    const result = prepareSearchWords('')
    expect(result.searchWords).toEqual([])
  })

  it('trims extra whitespace', () => {
    const result = prepareSearchWords('  hello   world  ')
    expect(result.searchWords).toEqual(['hello', 'world'])
  })

  it('deduplicates repeated words case-insensitively, keeping the first occurrence', () => {
    expect(prepareSearchWords('foo foo bar').searchWords).toEqual([
      'foo',
      'bar',
    ])
    expect(prepareSearchWords('Foo foo').searchWords).toEqual(['Foo'])
  })

  it('builds filter regexes for each word', () => {
    const result = prepareSearchWords('abc')
    expect(result.searchWordsData).toHaveLength(1)
    expect(result.searchWordsData[0].filterRegex).toBeInstanceOf(RegExp)
    expect(result.searchWordsData[0].scoreRegex).toBeInstanceOf(RegExp)
  })

  it('builds firstWordRegex', () => {
    const result = prepareSearchWords('abc def')
    expect(result.firstWordRegex).toBeInstanceOf(RegExp)
    expect(result.firstWordRegex.test('abc')).toBe(true)
    expect(result.firstWordRegex.test('def')).toBe(false)
  })

  it('returns null firstWordRegex for empty input', () => {
    const result = prepareSearchWords('')
    expect(result.firstWordRegex).toBeNull()
  })

  it('uses starts-with word boundary for first word', () => {
    const result = prepareSearchWords('The', {
      match: 'starts-with',
    })
    expect(result.searchWordsData[0].filterRegex.test('The Matrix')).toBe(
      true
    )
    expect(
      result.searchWordsData[0].filterRegex.test('Back to the Future')
    ).toBe(false)
  })

  it('anchors only the first term in starts-with mode, while later terms still follow matchInsideWordsFrom', () => {
    const result = prepareSearchWords('the de ter', {
      match: 'starts-with',
    })
    // Default matchInsideWordsFrom is 3 (0-based index 2).

    // Only the first term is anchored to the start of the item.
    expect(result.searchWordsData[0].filterRegex.test('the matrix')).toBe(
      true
    )
    expect(
      result.searchWordsData[0].filterRegex.test('over the top')
    ).toBe(false)

    // A later term before the threshold still requires a word boundary.
    expect(result.searchWordsData[1].filterRegex.test('de facto')).toBe(
      true
    )
    expect(result.searchWordsData[1].filterRegex.test('index')).toBe(false)

    // A later term at/after the threshold may match inside a word.
    expect(result.searchWordsData[2].filterRegex.test('determined')).toBe(
      true
    )
  })

  it('normalizes numeric input with starts-with and numbers', () => {
    const result = prepareSearchWords('123.456', {
      match: 'starts-with',
      numbers: true,
    })
    expect(result.searchWords).toEqual(['123456'])
  })

  it('exposes 0-based matchInsideWordsFromIndex on PreparedSearch', () => {
    const result = prepareSearchWords('a b c', { matchInsideWordsFrom: 3 })
    expect(result.matchInsideWordsFromIndex).toBe(2)
  })

  it('defaults matchInsideWordsFromIndex to 2 (1-based 3)', () => {
    const result = prepareSearchWords('a b c')
    expect(result.matchInsideWordsFromIndex).toBe(2)
  })

  it('exposes numbers on PreparedSearch', () => {
    const withNumbers = prepareSearchWords('123', { numbers: true })
    expect(withNumbers.numbers).toBe(true)

    const withoutNumbers = prepareSearchWords('123')
    expect(withoutNumbers.numbers).toBe(false)
  })
})

describe('findMatchingWords', () => {
  it('finds matching words in content', () => {
    const prepared = prepareSearchWords('hello')
    const matches = findMatchingWords('hello world', prepared)
    expect(matches).toHaveLength(1)
    expect(matches[0].word).toBe('hello')
    expect(matches[0].wordScore).toBeGreaterThan(0)
  })

  it('returns empty array for no match', () => {
    const prepared = prepareSearchWords('xyz')
    const matches = findMatchingWords('hello world', prepared)
    expect(matches).toHaveLength(0)
  })

  it('returns empty array for null content', () => {
    const prepared = prepareSearchWords('hello')
    const matches = findMatchingWords(null, prepared)
    expect(matches).toHaveLength(0)
  })

  it('matches case-insensitively', () => {
    const prepared = prepareSearchWords('HELLO')
    const matches = findMatchingWords('hello world', prepared)
    expect(matches).toHaveLength(1)
  })

  it('gives bonus score when matching first word', () => {
    const prepared = prepareSearchWords('hello')
    const matchFirst = findMatchingWords('hello world', prepared)
    const matchSecond = findMatchingWords('world hello', prepared)
    expect(matchFirst[0].wordScore).toBeGreaterThan(
      matchSecond[0].wordScore
    )
  })

  it('matches numbers with numbers enabled', () => {
    const prepared = prepareSearchWords('123', {
      numbers: true,
    })
    const matches = findMatchingWords('1234 5678', prepared)
    expect(matches).toHaveLength(1)
  })
})

describe('calculateTotalScore', () => {
  it('returns 0 for empty matches', () => {
    expect(calculateTotalScore([])).toBe(0)
  })

  it('sums match count and word scores', () => {
    const score = calculateTotalScore([
      { word: 'a', wordIndex: 0, wordScore: 3 },
      { word: 'b', wordIndex: 1, wordScore: 1 },
    ])
    // 2 (count) + 3 + 1 = 6
    expect(score).toBe(6)
  })
})

describe('passesNumericTermsCheck', () => {
  it('returns true when numbers is false', () => {
    const prepared = prepareSearchWords('123 456')
    expect(passesNumericTermsCheck([], prepared)).toBe(true)
  })

  it('returns true for single numeric term', () => {
    const prepared = prepareSearchWords('123', { numbers: true })
    expect(passesNumericTermsCheck([], prepared)).toBe(true)
  })

  it('returns false when not all numeric terms matched', () => {
    const prepared = prepareSearchWords('123 456', { numbers: true })
    const matched = [{ word: '123', wordIndex: 0, wordScore: 1 }]
    expect(passesNumericTermsCheck(matched, prepared)).toBe(false)
  })

  it('returns true when all numeric terms matched', () => {
    const prepared = prepareSearchWords('123 456', { numbers: true })
    const matched = [
      { word: '123', wordIndex: 0, wordScore: 1 },
      { word: '456', wordIndex: 1, wordScore: 1 },
    ]
    expect(passesNumericTermsCheck(matched, prepared)).toBe(true)
  })

  it('returns true for non-numeric multi-word search', () => {
    const prepared = prepareSearchWords('hello world', {
      numbers: true,
    })
    expect(passesNumericTermsCheck([], prepared)).toBe(true)
  })
})
