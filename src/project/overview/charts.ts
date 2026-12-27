import { init, use, type EChartsCoreOption } from 'echarts/core'
import { ScatterChart, BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
import { coordinate, type rankedOrigins } from './data'

use([ScatterChart, BarChart, GridComponent, TooltipComponent, SVGRenderer])

export type Plot = {
  points: ReturnType<typeof rankedOrigins>
  selected: number
  ranked: boolean
  label: string
  pick: (index: number) => void
}

function option(
  { points, selected, ranked, label }: Plot,
  width: number,
  height: number,
): EChartsCoreOption {
  const color = (i: number) => (i === selected ? '#ffca69' : '#72dbca')
  const common = {
    animation: false,
    backgroundColor: 'transparent',
    tooltip: {
      renderMode: 'richText',
      confine: true,
      formatter: ({ dataIndex }: { dataIndex: number }) => {
        const p = points[dataIndex]!
        return '#' + p.id + '  (' + coordinate(p) + ') · ' + label + ' ' + p.residents
      },
    },
  }
  if (ranked)
    return {
      ...common,
      grid: {
        left: 34,
        right: Math.max(46, String(points[0]!.residents).length * 8 + 10),
        top: 5,
        bottom: 5,
      },
      xAxis: { type: 'value', show: false, min: 0, max: Math.max(points[0]!.residents, 1) },
      yAxis: {
        type: 'category',
        inverse: true,
        data: points.map((p) => (p.index === selected ? '▸ ' + p.id : p.id)),
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { interval: 0, color: '#d8edeb' },
      },
      series: [
        {
          type: 'bar',
          barWidth: 8,
          showBackground: true,
          backgroundStyle: { color: '#ffffff14' },
          label: { show: true, position: 'right', color: '#fff9ed' },
          data: points.map((p) => ({
            value: p.residents,
            itemStyle: { color: color(p.index), borderRadius: 4 },
          })),
        },
      ],
    }
  const xs = points.map((p) => p.x),
    zs = points.map((p) => p.z)
  const w = Math.max(1, width - 44),
    h = Math.max(1, height - 72)
  const scale = Math.max(
    0.01,
    (Math.max(...xs) - Math.min(...xs)) / w,
    (Math.max(...zs) - Math.min(...zs)) / h,
  )
  function axis(values: number[], length: number) {
    const center = (Math.min(...values) + Math.max(...values)) / 2
    return {
      type: 'value',
      min: center - (length * scale) / 2,
      max: center + (length * scale) / 2,
      splitNumber: 5,
      axisTick: { show: false },
      axisLabel: { show: false },
      axisLine: { show: true, lineStyle: { color: '#84cbc04d', type: 'dashed' } },
      splitLine: { lineStyle: { color: '#99d7cf1c' } },
    }
  }
  return {
    ...common,
    grid: { left: 0, right: 0, top: 0, bottom: 0 },
    xAxis: axis(xs, width),
    yAxis: { ...axis(zs, height), inverse: true },
    series: [
      {
        type: 'scatter',
        clip: false,
        data: points.map((p) => {
          const ink = color(p.index)
          const active = p.index === selected
          return {
            value: [p.x, p.z],
            name: p.id,
            symbolSize: p.residents ? 27 * Math.sqrt(p.residents / points[0]!.residents) : 10,
            itemStyle: {
              color: p.residents ? ink : '#0b3547',
              borderColor: ink,
              borderWidth: active ? 3 : 1.6,
              opacity: 1,
              shadowBlur: active ? 12 : 0,
              shadowColor: ink,
            },
            label: {
              show: true,
              position: 'top',
              color: active ? '#ffcf7e' : '#c3dcd9',
              fontSize: 11,
              formatter: p.id,
            },
          }
        }),
        labelLayout: { hideOverlap: true },
      },
    ],
  }
}

export function mount(host: HTMLElement) {
  const chart = init(host, undefined, { renderer: 'svg' })
  let plot: Plot | undefined
  function draw() {
    if (plot && host.clientWidth && host.clientHeight)
      chart.setOption(option(plot, host.clientWidth, host.clientHeight), { notMerge: true })
  }
  chart.on('click', ({ dataIndex }) => {
    const p = plot?.points[dataIndex]
    if (p) plot?.pick(p.index)
  })
  const observer = new ResizeObserver(() => {
    chart.resize()
    draw()
  })
  observer.observe(host)
  return {
    update(next: Plot) {
      plot = next
      draw()
    },
    close() {
      observer.disconnect()
      chart.dispose()
    },
  }
}
