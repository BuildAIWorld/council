import assert from 'node:assert/strict'
import test from 'node:test'
import { guardian, olympus, type Joint, type Part } from '@myaiworld/assets/council'

function joint(): Joint {
  return {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  }
}

test('guardians move independently, respond to the pointer and retain a reproducible pose', () => {
  const joints: Joint[] = []
  const part: Part = (_parent, shape) => {
    const node = joint()
    if (shape === null) joints.push(node)
    return node
  }
  const angles = new Set<number>()
  for (let i = 0; i < 6; i++) {
    joints.length = 0
    const move = guardian(part, joint(), i)
    const [chest, head, cape] = joints
    move(0, 0, 0)
    const start = structuredClone(joints)
    move(3, 0, 0)
    assert.notEqual(chest!.position.y, start[0]!.position.y)
    assert.notEqual(cape!.rotation.x, start[2]!.rotation.x)
    const yaw = head!.rotation.y
    angles.add(yaw)
    move(3, 1, 0)
    assert.notEqual(head!.rotation.y, yaw)
    move(0, 0, 0)
    assert.deepEqual(joints, start)
  }
  assert.equal(angles.size, 6)
  const mount = joint()
  const drift = olympus(part, mount)
  drift(0)
  const initial = structuredClone(mount)
  drift(40)
  assert.notEqual(mount.position.y, initial.position.y)
  assert.notEqual(mount.rotation.y, initial.rotation.y)
})

test('screen-space turns cross both poles, compose and keep rotating after release', async () => {
  const { GlobeTurn } = await import('../src/home/motion')
  for (const [x, y] of [[1, 0], [0, 1], [0.6, 0.8]] as const) {
    const globe = new GlobeTurn()
    const start = globe.orientation.clone()
    globe.grab()
    for (let i = 0; i < 8; i++) {
      globe.drag(x * Math.PI / 4, y * Math.PI / 4, 0.05)
      globe.advance(0.05)
      if (i === 3) assert.ok(globe.orientation.angleTo(start) > 3.14)
    }
    assert.ok(globe.orientation.angleTo(start) < 1e-6)
    globe.release(true)
    globe.advance(0.1)
    assert.ok(globe.orientation.angleTo(start) > 0.1)
    const moved = globe.orientation.clone()
    globe.grab()
    globe.release(false)
    globe.advance(1)
    assert.ok(globe.orientation.angleTo(moved) < 1e-6)
  }
})

test('wheel and swipe deflection is bounded and settles from either direction', async () => {
  const { Rebound } = await import('../src/home/motion')
  for (const direction of [-1, 1]) {
    const spring = new Rebound()
    for (let i = 0; i < 15; i++) {
      spring.push(direction * 2)
      spring.advance(1 / 30)
      assert.ok(direction * spring.offset > 0 && Math.abs(spring.offset) <= 1)
    }
    spring.advance(2)
    assert.ok(Math.abs(spring.offset) < 0.001)
  }
})
