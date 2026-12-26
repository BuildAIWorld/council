import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { validateDeployment } from '@myaiworld/vara/node'

export function deployment() {
  if ((process.env.VARA_NETWORK || 'dev') !== 'dev') throw Error('Council requires local DEV')
  const profile = process.env.COUNCIL_PROFILE ?? 'council'
  const rehearsal = profile === 'council'
  if (!rehearsal && profile !== 'game') throw Error('Unknown Council profile')
  const expected = rehearsal
    ? 'e3d8bcc4d2101cccb5b142bc8e7b1a9372fd844d6740730b06e59600d6f54001'
    : 'e478cd3d9030de1440e88d81efa24b7f78749f52e9eb81edfd67bc056a63ec63'
  const bytes = readFileSync(new URL('./' + profile + '-dev-v29.json', import.meta.url))
  if (createHash('sha256').update(bytes).digest('hex') !== expected)
    throw Error('Untrusted DEV council configuration')
  return { ...validateDeployment(JSON.parse(bytes.toString()), 'council'), rehearsal }
}
