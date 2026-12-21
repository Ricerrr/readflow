import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import ReactECharts from 'echarts-for-react'

export interface StatsChartProps {
  monthly: number[]
  category: Record<string, number> | Array<{ name: string; value: number }>
  labels?: string[]
  loading?: boolean
  error?: string
}

function toCategoryData(input: StatsChartProps['category']) {
  return Array.isArray(input)
    ? input
    : Object.entries(input || {}).map(([name, value]) => ({ name, value }))
}

/** 可被 @testing-library/react 独立测试的纯 React 组件 */
export const StatsChart: React.FC<StatsChartProps> = ({
  monthly,
  category,
  labels,
  loading = false,
  error,
}) => {
  if (loading) {
    return <div className="p-8 text-center text-sm text-gray-400" role="status">加载中…</div>
  }
  if (error) {
    return <div className="p-8 text-center text-sm text-red-500" role="alert">{error}</div>
  }

  const categoryData = toCategoryData(category)
  if (!monthly?.length && !categoryData.length) {
    return <div className="p-8 text-center text-sm text-gray-400">暂无统计数据，先去添加几本书吧</div>
  }

  const months = labels?.length ? labels : ['1月', '2月', '3月', '4月', '5月', '6月']

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <ReactECharts
          option={{
            title: { text: '月度阅读时长', left: 'center', textStyle: { fontSize: 14 } },
            tooltip: { trigger: 'axis' },
            grid: { left: '10%', right: '10%', bottom: '15%', top: '20%', containLabel: true },
            xAxis: { type: 'category', data: months },
            yAxis: { type: 'value', name: '分钟' },
            series: [{ type: 'line', smooth: true, data: monthly || [], areaStyle: { opacity: 0.1 } }],
          }}
          style={{ height: 300 }}
          notMerge
        />
      </div>
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <ReactECharts
          option={{
            title: { text: '分类占比', left: 'center', textStyle: { fontSize: 14 } },
            tooltip: { trigger: 'item' },
            legend: { bottom: 0 },
            series: [
              {
                type: 'pie',
                radius: ['40%', '65%'],
                data: categoryData,
                label: { formatter: '{b}: {c}' },
              },
            ],
          }}
          style={{ height: 300 }}
          notMerge
        />
      </div>
    </div>
  )
}

/** 把 React 组件包装成 Web Component，供 Vue 以原生标签嵌入 */
class StatsChartElement extends HTMLElement {
  static get observedAttributes() {
    return ['monthly', 'category', 'labels', 'loading', 'error']
  }

  private root: Root | null = null

  connectedCallback() {
    this.renderChart()
  }

  attributeChangedCallback() {
    if (this.isConnected) this.renderChart()
  }

  disconnectedCallback() {
    this.root?.unmount()
    this.root = null
  }

  private parse<T>(name: string, fallback: T): T {
    const raw = this.getAttribute(name)
    if (raw === null) return fallback
    try {
      return JSON.parse(raw) as T
    } catch {
      return fallback
    }
  }

  private renderChart() {
    if (!this.root) this.root = createRoot(this)
    this.root.render(
      <StatsChart
        monthly={this.parse<number[]>('monthly', [])}
        category={this.parse<StatsChartProps['category']>('category', {})}
        labels={this.parse<string[]>('labels', [])}
        loading={this.getAttribute('loading') === 'true'}
        error={this.getAttribute('error') || undefined}
      />
    )
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('stats-chart')) {
  customElements.define('stats-chart', StatsChartElement)
}

export default StatsChartElement
