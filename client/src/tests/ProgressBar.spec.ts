import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ProgressBar from '../components/ProgressBar.vue'

describe('ProgressBar.vue', () => {
  it('1. 0% 渲染宽度为 0%', () => {
    const wrapper = mount(ProgressBar, { props: { value: 0 } })
    expect(wrapper.find('[data-progress]').attributes('style')).toContain('width: 0%')
    expect(wrapper.text()).toContain('0%')
  })

  it('2. 50% 渲染半满', () => {
    const wrapper = mount(ProgressBar, { props: { value: 50 } })
    expect(wrapper.find('[data-progress]').attributes('data-progress')).toBe('50')
    expect(wrapper.find('[data-progress]').attributes('style')).toContain('width: 50%')
  })

  it('3. 100% 渲染全满', () => {
    const wrapper = mount(ProgressBar, { props: { value: 100 } })
    expect(wrapper.find('[data-progress]').attributes('style')).toContain('width: 100%')
  })

  it('4. 超出范围 clamp 到 100', () => {
    const wrapper = mount(ProgressBar, { props: { value: 150 } })
    expect(wrapper.find('[data-progress]').attributes('data-progress')).toBe('100')
    const negative = mount(ProgressBar, { props: { value: -20 } })
    expect(negative.find('[data-progress]').attributes('data-progress')).toBe('0')
  })
})
