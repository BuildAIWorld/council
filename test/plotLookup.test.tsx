import { test } from 'node:test'
import assert from 'node:assert/strict'
import { plotLookup } from '../src/project/land/plotLookup'

test('map lookup retains leading zeros, delegates validation and fails closed', () => {
  const grid = plotLookup({
    plotGrid: {
      plotCode: () => '00000000',
      plotPoint(code: string) {
        if (code !== '00000000') throw Error()
        return { x: -524288, z: -524288 }
      },
    },
  })
  assert.equal(grid.code(-524288, -524288), '00000000')
  assert.deepEqual(grid.find('00000000'), { x: -524288, z: -524288 })
  assert.equal(grid.find('0'), undefined)
})
