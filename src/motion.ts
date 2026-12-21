import { Quaternion, Vector3 } from 'three'

// A screen-space turn composes with the last pose, including after crossing a pole.
export class GlobeTurn {
  readonly orientation = new Quaternion()
  private readonly step = new Quaternion()
  private readonly axis = new Vector3()
  private speed = 0
  private held = false
  longitude = 0

  grab() {
    this.speed = 0
    this.held = true
  }

  drag(dx: number, dy: number, seconds: number) {
    const angle = Math.hypot(dx, dy)
    if (!angle) return
    this.axis.set(dy, dx, 0).normalize()
    this.turn(angle)
    this.speed = Math.min(angle / Math.max(seconds, 0.016), 5)
  }

  release(coast: boolean) {
    this.held = false
    if (!coast) this.speed = 0
  }

  advance(seconds: number) {
    if (this.held) return
    this.longitude += seconds * 0.077
    if (this.speed < 0.001) return
    const decay = Math.exp(-2.7 * seconds)
    this.turn(this.speed * (1 - decay) / 2.7)
    this.speed *= decay
  }

  private turn(angle: number) {
    this.orientation.premultiply(this.step.setFromAxisAngle(this.axis, angle)).normalize()
  }
}

// Exact damped spring step. Large trackpad bursts cannot push the lens out of the scene.
export class Rebound {
  offset = 0
  private velocity = 0

  push(distance: number) {
    this.velocity = Math.max(-15, Math.min(15, this.velocity + distance * 38))
  }

  advance(dt: number) {
    const falloff = Math.exp(-8 * dt)
    const a = this.offset
    const b = (this.velocity + 8 * a) / 11
    const c = Math.cos(11 * dt)
    const s = Math.sin(11 * dt)
    const next = falloff * (a * c + b * s)
    this.offset = Math.max(-1, Math.min(1, next))
    this.velocity = Math.abs(next) > 1 ? 0 : falloff * 11 * (b * c - a * s) - 8 * next
  }

  reset() {
    this.offset = this.velocity = 0
  }
}
