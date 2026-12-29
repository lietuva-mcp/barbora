import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { tableRows } from '#test/markdown'
import { closeWorlds, world } from '#test/world'

afterEach(closeWorlds)

test('a page past the size limit is an error saying so', async () => {
  const { client } = await world()
  const answer = await client.call('barbora_search', { query: 'huge' })
  assert.equal(answer.isError, true)
  assert.match(answer.text, /larger than the 12 MB this server reads/)
})

test('a refusal is an error, sent once and never retried', async () => {
  const { client, site } = await world()
  const statuses = ['403', '429', '503', 'broken500']
  for (const status of statuses) {
    const answer = await client.call('barbora_search', { query: status })
    assert.equal(answer.isError, true, status)
    assert.match(
      answer.text,
      new RegExp(`HTTP ${status.slice(-3)}; the request was sent once`),
      status,
    )
  }
  assert.deepEqual(
    site.seen.map((url) => url.searchParams.get('q')),
    statuses,
  )
})

test('a bot challenge is an error saying so, sent once and never retried', async () => {
  const { client, site } = await world()
  const answer = await client.call('barbora_search', { query: 'challenge' })
  assert.equal(answer.isError, true)
  assert.match(answer.text, /HTTP 403 with a bot check/)
  assert.equal(site.seen.length, 1)
})

test('a 500 carrying the whole page of results is read, as Barbora has sent one, and asked for once', async () => {
  const { client, site } = await world()
  const answer = await client.call('barbora_search', { query: 'whole500' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(tableRows(answer.text).length, 5)
  assert.equal(site.seen.length, 1)
})
