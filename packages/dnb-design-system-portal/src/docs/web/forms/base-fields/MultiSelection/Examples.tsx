import ComponentBox from '../../../../../shared/tags/ComponentBox'
import { Form, Field } from '@dnb/eufemia/src/extensions/forms'
import { NumberFormat } from '@dnb/eufemia/src'
import { Provider, useTranslation } from '@dnb/eufemia/src/shared'
import { createMultiSelectionVirtualization } from '@dnb/eufemia/src/extensions/forms/Field/MultiSelection/Virtualization'

const virtualizedMultiSelection = createMultiSelectionVirtualization()
const virtualizedItems = Array.from({ length: 10000 }, (_, index) => ({
  value: `item-${index}`,
  title: `Item ${index + 1}`,
}))

export const Basic = () => (
  <ComponentBox data-visual-test="multi-selection-basic">
    {() => {
      const cities = [
        {
          value: 'oslo',
          title: 'Oslo',
          description: 'Capital of Norway',
        },
        {
          value: 'stockholm',
          title: 'Stockholm',
          description: 'Capital of Sweden',
        },
        {
          value: 'copenhagen',
          title: 'Copenhagen',
          description: 'Capital of Denmark',
        },
        {
          value: 'helsinki',
          title: 'Helsinki',
          description: 'Capital of Finland',
        },
        {
          value: 'reykjavik',
          title: 'Reykjavik',
          description: 'Capital of Iceland',
        },
      ]
      return <Field.MultiSelection label="Select cities" data={cities} />
    }}
  </ComponentBox>
)

export const Virtualized = () => (
  <ComponentBox scope={{ virtualizedItems, virtualizedMultiSelection }}>
    <Field.MultiSelection
      label="Select from 10,000 items"
      data={virtualizedItems}
      listDriver={virtualizedMultiSelection}
      showSearchField
      showSelectAll
      showConfirmButton
    />
  </ComponentBox>
)

export const WithSelectAll = () => (
  <ComponentBox>
    {() => {
      const cities = [
        { value: 'oslo', title: 'Oslo', text: 'Capital of Norway' },
        {
          value: 'stockholm',
          title: 'Stockholm',
          text: 'Capital of Sweden',
        },
        {
          value: 'copenhagen',
          title: 'Copenhagen',
          text: 'Capital of Denmark',
        },
        {
          value: 'helsinki',
          title: 'Helsinki',
          text: 'Capital of Finland',
        },
        {
          value: 'reykjavik',
          title: 'Reykjavik',
          text: 'Capital of Iceland',
        },
      ]
      return (
        <Field.MultiSelection
          label="Select cities"
          data={cities}
          showSelectAll
          width="medium"
        />
      )
    }}
  </ComponentBox>
)

const listOfFruits = [
  {
    value: 'apple',
    title: 'Apple',
    text: 1.5,
    description: 'Red fruit',
  },
  {
    value: 'banana',
    title: 'Banana',
    text: 0.75,
    description: 'Yellow fruit',
  },
  {
    value: 'orange',
    title: 'Orange',
    text: 1.25,
    description: 'Orange fruit',
  },
  {
    value: 'grape',
    title: 'Grape',
    text: 2.0,
    description: 'Small green fruit',
  },
  {
    value: 'strawberry',
    title: 'Strawberry',
    text: 2.5,
    description: 'Red berry',
  },
  {
    value: 'blueberry',
    title: 'Blueberry',
    text: 3.0,
    description: 'Small blue fruit',
  },
  {
    value: 'raspberry',
    title: 'Raspberry',
    text: 3.5,
    description: 'Red berry',
  },
  {
    value: 'blackberry',
    title: 'Blackberry',
    text: 3.5,
    description: 'Dark berry',
  },
  {
    value: 'watermelon',
    title: 'Watermelon',
    text: 5.0,
    description: 'Large red fruit',
  },
  {
    value: 'mango',
    title: 'Mango',
    text: 2.75,
    description: 'Tropical fruit',
  },
  {
    value: 'pineapple',
    title: 'Pineapple',
    text: 3.5,
    description: 'Spiky tropical',
  },
  {
    value: 'papaya',
    title: 'Papaya',
    text: 2.25,
    description: 'Orange tropical',
  },
  {
    value: 'kiwi',
    title: 'Kiwi',
    text: 1.75,
    description: 'Green fruit',
  },
  {
    value: 'peach',
    title: 'Peach',
    text: 1.5,
    description: 'Fuzzy fruit',
  },
  {
    value: 'plum',
    title: 'Plum',
    text: 1.25,
    description: 'Purple fruit',
  },
  {
    value: 'cherry',
    title: 'Cherry',
    text: 4.0,
    description: 'Small red fruit',
  },
  {
    value: 'lemon',
    title: 'Lemon',
    text: 0.8,
    description: 'Yellow citrus',
  },
  {
    value: 'lime',
    title: 'Lime',
    text: 0.9,
    description: 'Green citrus',
  },
  {
    value: 'grapefruit',
    title: 'Grapefruit',
    text: 1.5,
    description: 'Large citrus',
  },
  {
    value: 'avocado',
    title: 'Avocado',
    text: 2.5,
    description: 'Green creamy',
  },
]
const fruits = listOfFruits.map((fruit) => ({
  ...fruit,
  text: <NumberFormat.Currency value={fruit.text} />,
}))
export const WithSearch = () => (
  <ComponentBox scope={{ fruits }}>
    {() => {
      return (
        <Field.MultiSelection
          label="Select fruits"
          data={fruits}
          showSearchField
        />
      )
    }}
  </ComponentBox>
)

export const WithConfirmCancel = () => (
  <ComponentBox data-visual-test="multi-selection-confirm-cancel">
    {() => {
      const cities = [
        { value: 'oslo', title: 'Oslo', text: 'Capital of Norway' },
        {
          value: 'stockholm',
          title: 'Stockholm',
          text: 'Capital of Sweden',
        },
        {
          value: 'copenhagen',
          title: 'Copenhagen',
          text: 'Capital of Denmark',
        },
        {
          value: 'helsinki',
          title: 'Helsinki',
          text: 'Capital of Finland',
        },
        {
          value: 'reykjavik',
          title: 'Reykjavik',
          text: 'Capital of Iceland',
        },
      ]
      return (
        <Field.MultiSelection
          label="Select cities"
          data={cities}
          showSearchField
          showSelectAll
          showConfirmButton
        />
      )
    }}
  </ComponentBox>
)

export const WithSelectedItems = () => (
  <ComponentBox>
    {() => {
      const cities = [
        { value: 'oslo', title: 'Oslo', text: 'Capital of Norway' },
        {
          value: 'stockholm',
          title: 'Stockholm',
          text: 'Capital of Sweden',
        },
        {
          value: 'copenhagen',
          title: 'Copenhagen',
          text: 'Capital of Denmark',
        },
        {
          value: 'helsinki',
          title: 'Helsinki',
          text: 'Capital of Finland',
        },
        {
          value: 'reykjavik',
          title: 'Reykjavik',
          text: 'Capital of Iceland',
        },
      ]
      return (
        <Field.MultiSelection
          label="Select cities"
          data={cities}
          value={['stockholm']}
          showSelectedTags
        />
      )
    }}
  </ComponentBox>
)

export const WithNestedItems = () => (
  <ComponentBox>
    <Field.MultiSelection
      label="Select regions"
      showSelectAll
      data={[
        {
          value: 'scandinavia',
          title: 'Scandinavia',
          children: [
            { value: 'oslo', title: 'Oslo', text: 'Capital of Norway' },
            {
              value: 'stockholm',
              title: 'Stockholm',
              text: 'Capital of Sweden',
            },
            {
              value: 'copenhagen',
              title: 'Copenhagen',
              text: 'Capital of Denmark',
            },
          ],
        },
        {
          value: 'nordic',
          title: 'Other Nordic',
          children: [
            {
              value: 'helsinki',
              title: 'Helsinki',
              text: 'Capital of Finland',
            },
            {
              value: 'reykjavik',
              title: 'Reykjavik',
              text: 'Capital of Iceland',
            },
          ],
        },
      ]}
    />
  </ComponentBox>
)

export const WithDisabledItems = () => (
  <ComponentBox>
    <Field.MultiSelection
      label="Select available languages"
      data={[
        { value: 'nodejs', title: 'Node.js', text: 'JavaScript runtime' },
        {
          value: 'python',
          title: 'Python',
          text: 'General purpose language',
          disabled: true,
        },
        {
          value: 'rust',
          title: 'Rust',
          text: 'Systems programming language',
        },
        {
          value: 'golang',
          title: 'Go',
          text: 'Compiled language',
          disabled: true,
        },
        { value: 'java', title: 'Java', text: 'Enterprise language' },
      ]}
    />
  </ComponentBox>
)

export const WithDataPath = () => (
  <ComponentBox>
    <Form.Handler
      data={{
        colors: [
          { value: 'red', title: 'Red', text: 'Primary color' },
          { value: 'green', title: 'Green', text: 'Secondary color' },
          { value: 'blue', title: 'Blue', text: 'Tertiary color' },
          { value: 'yellow', title: 'Yellow', text: 'Accent color' },
        ],
      }}
    >
      <Field.MultiSelection
        label="Select colors"
        dataPath="/colors"
        value={['red']}
        help={{
          title: 'Help text',
          content: 'Additional information about this field',
        }}
      />
    </Form.Handler>
  </ComponentBox>
)

export const Disabled = () => (
  <ComponentBox>
    {() => {
      const cities = [
        { value: 'oslo', title: 'Oslo', text: 'Capital of Norway' },
        {
          value: 'stockholm',
          title: 'Stockholm',
          text: 'Capital of Sweden',
        },
        {
          value: 'copenhagen',
          title: 'Copenhagen',
          text: 'Capital of Denmark',
        },
        {
          value: 'helsinki',
          title: 'Helsinki',
          text: 'Capital of Finland',
        },
        {
          value: 'reykjavik',
          title: 'Reykjavik',
          text: 'Capital of Iceland',
        },
      ]
      return (
        <Field.MultiSelection
          label="Disabled field"
          disabled
          data={cities}
        />
      )
    }}
  </ComponentBox>
)

export const WithError = () => (
  <ComponentBox>
    {() => {
      const cities = [
        { value: 'oslo', title: 'Oslo', text: 'Capital of Norway' },
        {
          value: 'stockholm',
          title: 'Stockholm',
          text: 'Capital of Sweden',
        },
        {
          value: 'copenhagen',
          title: 'Copenhagen',
          text: 'Capital of Denmark',
        },
        {
          value: 'helsinki',
          title: 'Helsinki',
          text: 'Capital of Finland',
        },
        {
          value: 'reykjavik',
          title: 'Reykjavik',
          text: 'Capital of Iceland',
        },
      ]
      return (
        <Form.Handler>
          <Form.Card>
            <Field.MultiSelection
              label="Select cities"
              path="/cities"
              required
              minItems={2}
              data={cities}
              showSearchField
              showSelectedTags
            />
            <Form.SubmitButton />
          </Form.Card>
        </Form.Handler>
      )
    }}
  </ComponentBox>
)

export const WithManySelectedItems = () => (
  <ComponentBox data-visual-test="multi-selection-many-selected-items">
    {() => {
      const items = Array.from({ length: 30 }, (_, i) => ({
        value: `item${i + 1}`,
        title: `Item ${i + 1}`,
        description: `Description for item ${i + 1}`,
      }))
      return (
        <Field.MultiSelection
          label="Select items"
          data={items}
          value={items.slice(0, 25).map((item) => item.value)}
          showSelectedTags
          showSelectAll
          showSearchField
        />
      )
    }}
  </ComponentBox>
)

export const WithSearchOptions = () => (
  <ComponentBox>
    {() => {
      const accounts = [
        {
          value: 'acc1',
          title: 'Brukskonto',
          text: '2000 12 34567',
        },
        {
          value: 'acc2',
          title: 'Sparekonto',
          text: '2223 33 44425',
        },
        {
          value: 'acc3',
          title: 'BSU',
          text: '1234 56 78901',
        },
        {
          value: 'acc4',
          title: 'Felleskonto',
          text: '9876 54 32100',
        },
      ]
      return (
        <Field.MultiSelection
          label="Select accounts"
          data={accounts}
          showSearchField
          search={{ numbers: true }}
        />
      )
    }}
  </ComponentBox>
)

export const WithPlaceholder = () => (
  <ComponentBox>
    <Field.MultiSelection
      label="Account filter"
      placeholder="All accounts"
      data={[
        { value: 'current', title: 'Current account' },
        { value: 'savings', title: 'Savings account' },
        { value: 'tax', title: 'Tax account' },
      ]}
    />
  </ComponentBox>
)

export const WithCustomItems = () => (
  <ComponentBox scope={{ useTranslation }}>
    {() => {
      const AccountFilter = () => {
        const { formatMessage } = useTranslation()
        const notSaved = formatMessage('AccountFilter.notSaved', {})
        return (
          <Field.MultiSelection
            label="Accounts"
            data={[
              {
                value: '00000000000',
                title: 'Current account',
                text: '0000 00 00000',
              },
              {
                value: '00000000001',
                title: 'Savings account',
                text: '0000 00 00001',
              },
              {
                value: '00000000002',
                title: 'Tax account',
                text: '0000 00 00002',
              },
              {
                value: '00000000003',
                title: 'Payroll account',
                text: '0000 00 00003',
              },
            ]}
            showSearchField
            search={{ numbers: true }}
            showSelectedTags
            showConfirmButton
            resolveCustomItem={(query) => {
              const value = query.replace(/\s/g, '')
              const match = /^(\d{4})(\d{2})(\d{5})$/.exec(value)
              if (match) {
                return {
                  value,
                  title: match.slice(1).join(' '),
                  description: notSaved,
                }
              }
            }}
            validateCustomItem={async () => {
              await new Promise((resolve) => setTimeout(resolve, 1500))
              return true
            }}
          />
        )
      }

      return (
        <Provider
          translations={{
            'nb-NO': {
              'MultiSelectionField.continueTyping': 'Skriv inn 11 sifre',
              'AccountFilter.notSaved': 'Ikke lagret i mottakerlisten',
            },
            'en-GB': {
              'MultiSelectionField.continueTyping': 'Enter 11 digits',
              'AccountFilter.notSaved': 'Not saved in the recipient list',
            },
            'da-DK': {
              'MultiSelectionField.continueTyping': 'Indtast 11 cifre',
              'AccountFilter.notSaved': 'Ikke gemt på modtagerlisten',
            },
            'sv-SE': {
              'MultiSelectionField.continueTyping': 'Ange 11 siffror',
              'AccountFilter.notSaved': 'Inte sparat i mottagarlistan',
            },
          }}
        >
          <AccountFilter />
        </Provider>
      )
    }}
  </ComponentBox>
)

export const VariantInline = () => (
  <ComponentBox data-visual-test="multi-selection-variant-inline">
    {() => {
      const cities = [
        { value: 'oslo', title: 'Oslo' },
        { value: 'stockholm', title: 'Stockholm' },
        { value: 'copenhagen', title: 'Copenhagen' },
        { value: 'helsinki', title: 'Helsinki' },
        { value: 'reykjavik', title: 'Reykjavik' },
      ]
      return (
        <Field.MultiSelection
          label="Select cities"
          variant="inline"
          value={['stockholm']}
          data={cities}
          showSelectAll
          showSearchField
          showSelectedTags
        />
      )
    }}
  </ComponentBox>
)

export const ScrollableInline = () => (
  <ComponentBox
    scope={{ fruits }}
    data-visual-test="multi-selection-scrollable-inline"
  >
    {() => {
      return (
        <Field.MultiSelection
          label="Select fruits"
          variant="inline"
          data={fruits}
          value={['apple', 'banana']}
          maxHeight="16rem"
          selectedItemsCollapsibleThreshold={20}
          showSearchField
          showSelectAll
          showSelectedTags
        />
      )
    }}
  </ComponentBox>
)
