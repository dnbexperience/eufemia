import Table, {
  Tr,
  Th,
  Td,
  useTableKeyboardNavigation,
} from '@dnb/eufemia/src/components/Table'
import Button from '@dnb/eufemia/src/components/Button'

const columns = [0, 1, 2, 3, 4, 5]

export default function KeyboardNavigation() {
  const navRef = useTableKeyboardNavigation()

  return (
    <div style={{ width: '18rem', margin: '2rem' }}>
      <Table.ScrollView>
        <Table ref={navRef} border outline>
          <caption className="dnb-sr-only">Keyboard navigation</caption>
          <thead>
            <Tr>
              {columns.map((column) => (
                <Th key={column}>Column {column}</Th>
              ))}
            </Tr>
          </thead>
          <tbody>
            {[0, 1].map((row) => (
              <Tr key={row}>
                {columns.map((column) => (
                  <Td key={column}>
                    <Button
                      variant="tertiary"
                      text={`Button ${row}-${column}`}
                    />
                  </Td>
                ))}
              </Tr>
            ))}
          </tbody>
        </Table>
      </Table.ScrollView>
    </div>
  )
}
