type AddressCodec = Pick<typeof import('@myaiworld/vara/council').plotGrid, 'plotCode' | 'plotPoint'>
export function plotLookup({ plotGrid: { plotCode, plotPoint } }: { plotGrid: AddressCodec }) {
  return {
    code(x: number, z: number) {
      try {
        return String(plotCode(x, z))
      } catch {
        return undefined
      }
    },
    find(code: string) {
      try {
        const { x, z } = plotPoint(code)
        return { x: Number(x), z: Number(z) }
      } catch {
        return undefined
      }
    },
  }
}
