import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { tableRows, withoutDate } from '#test/markdown'
import { closeWorlds, world } from '#test/world'

afterEach(closeWorlds)

/** The cells of the one product a search answers, without its link. */
async function onlyRow(query: string): Promise<string[]> {
  const { client } = await world()
  const answer = await client.call('barbora_search', { query })
  assert.equal(answer.isError, false, answer.text)
  const rows = tableRows(answer.text)
  assert.equal(rows.length, 1)
  return (rows[0] ?? []).slice(0, -1)
}

test("a search answers the page's products in order, with what anyone pays and the offer apart", async () => {
  const { client, site } = await world()
  const answer = await client.call('barbora_search', { query: '  pienas ' })
  assert.equal(answer.isError, false, answer.text)
  const at = `${site.origin}/p`
  assert.equal(
    withoutDate(answer.text),
    [
      '## barbora.lt: "pienas", 5 of 390',
      '',
      '| Name | Regular price | Per unit | Offer | Stock | Link |',
      '| --- | --- | --- | --- | --- | --- |',
      `| UAT pienas FARM MILK, 3,2% rieb., 1 l | 0.89 € | 0.89 €/l | — | in stock | [open](${at}/uat-pienas-farm-milk-3-2-proc-rieb-1-l) |`,
      `| Glaistytas varškės sūrelis NYKŠTUKAS su kondensuotu pienu, 24,1 % rieb., 45 g | 0.65 € | 14.44 €/kg | 3 for 1.39 € with the AČIŪ card, until 2027-01-04 | in stock | [open](${at}/gl-varskes-surelis-nykstukas-su-sutirst-pienu-21-proc-rieb-45-g) |`,
      `| Ruginės duonos traškučiai LINKOSUO, grietinės skonio, 150 g | 2.49 € | 16.6 €/kg | 2.19 € (14.6 €/kg) with the AČIŪ card, until 2027-01-04 | in stock | [open](${at}/rugines-duonos-traskuciai-linkosuo-grietines-skonio-150-g) |`,
      `| Ekologiškų vaisių batonėlių rinkinys HIPP, nuo 12 mėn., 100 g | 6.99 € | 69.9 €/kg | 30% off 2 or more with the AČIŪ card, until 2027-01-04 | in stock | [open](${at}/ekologisku-vaisiu-batoneliu-rinkinys-hipp-nuo-12-men-100-g-51040) |`,
      `| Maisto papildas HIMALAYA PARTY SMART, 1 vnt. | 1.49 € | 1.49 €/piece | — | out of stock | [open](${at}/maisto-papildas-himalaya-party-smart-1-vnt) |`,
      '',
      '_Source: barbora.lt, public pages, read DATE._',
    ].join('\n'),
  )
  assert.equal(site.seen[0]?.pathname, '/search')
  assert.equal(site.seen[0]?.searchParams.get('q'), 'pienas')
})

test('limit cuts the list at its first products, and the site’s total stays', async () => {
  const { client } = await world()
  const answer = await client.call('barbora_search', { query: 'pienas', limit: 2 })
  assert.match(answer.text, /^## barbora\.lt: "pienas", 2 of 390\n/)
  assert.deepEqual(
    tableRows(answer.text).map((row) => row[1]),
    ['0.89 €', '0.65 €'],
  )
})

test('a price reduced for everyone is the regular price, beside what it was', async () => {
  assert.deepEqual(await onlyRow('reduced'), [
    'Pienas, 1 l',
    '0.89 €',
    '0.89 €/l',
    'reduced from 1.19 €, until 2027-01-04',
    'in stock',
  ])
})

test("an offer of a kind not known is named by the site's own word, never guessed at", async () => {
  assert.equal(
    (await onlyRow('novel'))[3],
    'an offer of the site\'s type "Lottery" with the AČIŪ card',
  )
})

test('a price per unit the site leaves out is —, and a stock state not known is its own word', async () => {
  assert.deepEqual(await onlyRow('bare'), ['Pienas, 1 l', '0.89 €', '—', '—', 'soon'])
})

test('bad arguments are refused before the site is asked', async () => {
  const { client, site } = await world()
  for (const args of [
    {},
    { query: '  ' },
    { query: 5 },
    { query: 'a'.repeat(201) },
    { query: 'pienas', limit: 0 },
    { query: 'pienas', limit: 61 },
    { query: 'pienas', limit: 2.5 },
    { query: 'pienas', limit: '2' },
  ]) {
    const answer = await client.call('barbora_search', args)
    assert.equal(answer.isError, true, `${JSON.stringify(args)} answered ${answer.text}`)
  }
  assert.equal(site.seen.length, 0)
})

test("the site's own count of 0 is one sentence saying what was searched, not an error", async () => {
  const { client } = await world()
  const answer = await client.call('barbora_search', { query: 'nothing' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    withoutDate(answer.text),
    'No products for "nothing" on barbora.lt.\n\n_Source: barbora.lt, public pages, read DATE._',
  )
})

test('an answer is Markdown, never JSON', async () => {
  const { client } = await world()
  for (const query of ['pienas', 'nothing']) {
    const answer = await client.call('barbora_search', { query })
    assert.throws(() => JSON.parse(answer.text), SyntaxError, query)
  }
})

test('a page that is neither products nor an empty search is an error, not an empty list', async () => {
  const { client } = await world()
  const queries = ['changed', 'scriptless', 'uncounted', 'hollow', 'untitled', 'unpriced']
  for (const query of [...queries, 'unlinked', 'offsite']) {
    const answer = await client.call('barbora_search', { query })
    assert.equal(answer.isError, true, `${query} answered ${answer.text}`)
    assert.match(answer.text, /not one these tools can read/, query)
  }
})
