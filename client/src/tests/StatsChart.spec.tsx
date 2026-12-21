import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import React from 'react'

// ECharts 依赖 canvas，jsdom 下用轻量 mock 替代，专注测试组件逻辑
vi.mock('echarts-for-react', () => ({
  default: ({ option }: { option: { title?: { text?: string } } }) => (
    <div data-testid="echarts">{option.title?.text}</div>
  ),
}))

import { StatsChart } from '../components/react/StatsChart'

describe('StatsChart.tsx（React 组件）', () => {
  it('1. 有数据时渲染两个图表', () => {
    render(<StatsChart monthly={[10, 20, 30]} category={{ 技术: 3, 文学: 2 }} />)
    expect(screen.getAllByTestId('echarts')).toHaveLength(2)
    expect(screen.getByText('月度阅读时长')).toBeTruthy()
    expect(screen.getByText('分类占比')).toBeTruthy()
  })

  it('2. loading 状态不崩溃并显示提示', () => {
    render(<StatsChart monthly={[]} category={{}} loading />)
    expect(screen.getByRole('status').textContent).toContain('加载中')
  })

  it('3. 空数据显示提示', () => {
    render(<StatsChart monthly={[]} category={{}} />)
    expect(screen.getByText(/暂无统计数据/)).toBeTruthy()
  })

  it('4. 错误态显示错误信息', () => {
    render(<StatsChart monthly={[]} category={{}} error="加载失败" />)
    expect(screen.getByRole('alert').textContent).toBe('加载失败')
  })
})
