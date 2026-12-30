import { test, expect } from './fixtures'

test('add, complete and delete a todo', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Todos' })).toBeVisible()

  const input = page.getByLabel('New todo')
  await input.fill('Buy milk')
  await page.getByRole('button', { name: 'Add' }).click()
  await input.fill('Write tests')
  await input.press('Enter')

  await expect(page.getByRole('listitem')).toHaveCount(2)
  await expect(page.getByTestId('count')).toHaveText('2 left')

  await page.getByLabel('Toggle Buy milk').check()
  await expect(page.getByTestId('count')).toHaveText('1 left')

  await page.getByLabel('Delete Buy milk').click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('listitem')).toHaveText(/Write tests/)
})

test('ignores blank input', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('New todo').fill('   ')
  await page.getByRole('button', { name: 'Add' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(0)
})
