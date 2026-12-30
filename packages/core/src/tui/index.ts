import type { Key } from 'node:readline'
import type { Answers, Field } from './draft'
import type { Focus } from './layout'
import type { Surface } from './render'
import type { Screen } from './terminal'
import { existsSync, statSync } from 'node:fs'
import { drawFooter, drawHeader } from './components/actionBar'
import { createBasicForm } from './components/basicForm'
import { drawEnvironment, drawFieldHint, drawOptions } from './components/fieldEditor'
import { drawNavigation } from './components/navigation'
import { overwriteDialog } from './components/overwriteDialog'
import { createPreview } from './components/preview'
import { createDraft } from './draft'
import { needsOverwrite } from './file'
import { panelLayout } from './layout'
import { Cancelled } from './onCancel'
import { openTerminal } from './terminal'

export type { Answers } from './draft'

export function openConfigPanel(): Promise<Answers> {
  return openTerminal<Answers>((finish) => {
    const { draft, sections, answers, preview } = createDraft()
    const openedAt = Date.now()
    let active = 'basic'
    let focus: Focus = 'editor'
    let cursor = 0
    let query = ''
    let layout = panelLayout(0, 0)
    let dialog: Screen | undefined
    let error = ''
    const basicForm = createBasicForm(draft, () => {
      error = ''
    })
    const previewPanel = createPreview(() => preview(active === 'basic'), select)

    function tabs() {
      const items = sections(query)
      if (!layout.sidebar)
        items.push({ id: 'preview', label: '创建预览', title: '核对项目配置', fields: [] })
      return items
    }

    function select(id: string, next: Focus = 'editor') {
      active = id
      focus = next
      query = ''
      cursor = id === 'template' ? Math.max(0, currentFields().findIndex(field => field.selected)) : 0
      error = ''
      basicForm.resetCaretBlink()
    }

    function stepTab(move: number) {
      const items = tabs()
      const index = items.findIndex(t => t.id === active)
      select(items[(index + move + items.length) % items.length].id, 'nav')
    }

    function nextConfig(items = tabs()) {
      const next = items[items.findIndex(item => item.id === active) + 1]
      return next?.id === 'preview' ? undefined : next
    }

    function currentFields() {
      return sections(query).find(section => section.id === active)!.fields
    }

    function updateQuery(value: string) {
      query = value
      cursor = 0
      error = ''
    }

    function advance() {
      if (active === 'basic') {
        const fields = currentFields()
        if (cursor === 0) {
          cursor = fields.findIndex(field => field.selected)
          return
        }
        edit(cursor, fields[cursor])
      }
      if (active === 'template') {
        const field = currentFields()[cursor]
        if (!field)
          return
        if (!field.selected)
          return edit(cursor, field)
      }
      const next = nextConfig()
      if (!next)
        return create()
      previewPanel.reset()
      select(next.id)
    }

    function create() {
      const result = answers()
      if (!result) {
        select('template')
        error = '请先选择社区模板'
        return
      }
      if (existsSync(result.projectName) && !statSync(result.projectName).isDirectory()) {
        select('basic')
        error = '请换一个未被文件占用的名称'
        return
      }
      if (needsOverwrite(result.projectName, result.templateType)) {
        dialog = overwriteDialog(result.projectName, (overwrite) => {
          dialog = undefined
          if (overwrite)
            finish({ ...result, shouldOverwrite: true })
        })
      }
      else {
        finish(result)
      }
    }

    function edit(i: number, field: Field) {
      cursor = i
      focus = 'editor'
      error = ''
      basicForm.resetCaretBlink()
      field.apply?.()
      previewPanel.reset()
    }

    function draw(s: Surface) {
      layout = panelLayout(s.cols, s.rows)
      const { pad, short, top, navY, fieldArea, hintY, sidebar } = layout
      if (active === 'preview' && sidebar)
        select('basic', 'preview')
      if (!sidebar && focus === 'preview')
        select('preview')

      const items = tabs()
      const section = items.find(item => item.id === active)!
      const headerFrame = drawHeader(s, pad, short, {
        focused: focus === 'create' && !dialog,
        enabled: !dialog,
        openedAt,
        projectName: draft.projectName,
        editName: () => select('basic'),
        create,
      })
      let caretFrame: number | undefined
      drawNavigation(s, pad, navY, short, {
        items,
        section,
        focused: focus === 'nav',
        select,
        stepTab,
        focus: () => { focus = 'nav' },
      })

      const { x, width } = fieldArea
      const number = String(items.indexOf(section) + 1).padStart(2, '0')
      s.text(x, top, 4, ` ${number} `, 'button')
      s.text(x + 5, top, width - 5, section.title, 'title')
      if (section.selectedCount !== undefined && width >= 26)
        s.text(x + width - 12, top, 12, `已选 ${section.selectedCount}/${section.fields.length}`, 'muted')
      if (active === 'preview') {
        previewPanel.draw(s, layout.previewTab)
      }
      else {
        const props = { fields: section.fields, cursor, focused: focus === 'editor', edit }
        if (active === 'basic') {
          caretFrame = basicForm.draw(s, fieldArea, { ...props, focused: props.focused && !dialog })
        }
        else if (active === 'environment') {
          drawEnvironment(s, fieldArea, props)
        }
        else if (active === 'template') {
          const { y, height } = fieldArea
          const inset = height > 1 ? 1 : 0
          if (inset)
            s.text(x, y, width, query ? `筛选：${query}` : '输入模板名称筛选', 'muted')
          if (section.fields.length)
            drawOptions(s, { ...fieldArea, y: y + inset, height: height - inset }, props)
          else
            s.text(x, y + inset, width, '没有匹配的模板', 'muted')
        }
        else {
          drawOptions(s, fieldArea, props)
        }
        drawFieldHint(s, x, hintY, width, short, section.fields[cursor]?.hint ?? (active === 'template' ? '退格修改关键词，Esc 清除筛选' : ''), error)
      }
      if (sidebar) {
        previewPanel.drawSidebar(s, sidebar, focus === 'preview', () => {
          focus = 'preview'
        })
      }
      drawFooter(s, pad, short, { section, next: nextConfig(items), cursor, focus, filtering: active === 'template' && !!query, activate: () => key('', { name: 'return' }) })
      dialog?.draw(s)
      return headerFrame !== undefined && caretFrame !== undefined ? Math.min(headerFrame, caretFrame) : headerFrame ?? caretFrame
    }

    function move(delta: number) {
      if (focus === 'preview' || active === 'preview') {
        previewPanel.scroll(delta)
      }
      else {
        const fields = currentFields()
        cursor = Math.max(0, Math.min(fields.length - 1, cursor + delta))
      }
    }

    function key(text: string, key: Key) {
      if (dialog)
        return dialog.key(text, key)
      if (key.name === 'f10')
        return create()
      if (key.name === 'tab') {
        const zones: Focus[] = layout.sidebar ? ['nav', 'editor', 'preview', 'create'] : ['nav', 'editor', 'create']
        focus = zones[(zones.indexOf(focus) + (key.shift ? -1 : 1) + zones.length) % zones.length]
        return
      }
      if (key.name === 'escape') {
        if (focus === 'editor' && active === 'template' && query)
          return updateQuery('')
        if (focus === 'nav')
          throw new Cancelled()
        focus = 'nav'
        return
      }
      if (key.name === 'left' || key.name === 'right') {
        if (focus === 'editor' && active === 'basic' && cursor === 0)
          return basicForm.nameKey(text, key)
        return stepTab(key.name === 'left' ? -1 : 1)
      }
      if (key.name === 'up' || key.name === 'down') {
        if (focus === 'nav' || focus === 'create') {
          focus = 'editor'
          return
        }
        return move(key.name === 'up' ? -1 : 1)
      }
      if (focus === 'create') {
        if (key.name === 'return' || key.name === 'space')
          create()
        return
      }
      if (focus === 'nav') {
        if (key.name === 'return')
          focus = 'editor'
        return
      }
      if (focus === 'preview' || active === 'preview') {
        if (key.name === 'return')
          create()
        return
      }
      if (key.name === 'return')
        return advance()
      if (active === 'basic' && cursor === 0) {
        basicForm.nameKey(text, key)
        return
      }
      if (active === 'template' && !key.ctrl && !key.meta) {
        if (key.name === 'backspace')
          return updateQuery(Array.from(query).slice(0, -1).join(''))
        if (key.name !== 'space' && text && Array.from(text).every(ch => ch >= ' ' && ch !== '\x7F'))
          return updateQuery(query + text)
      }
      if (key.name === 'a' && !key.ctrl && !key.meta) {
        sections(query).find(section => section.id === active)?.toggleAll?.()
        return
      }
      if (key.name === 'space') {
        const field = currentFields()[cursor]
        if (field)
          edit(cursor, field)
      }
    }

    return {
      draw,
      key,
      paste(text) {
        if (dialog || focus !== 'editor')
          return
        if (active === 'template')
          updateQuery(query + Array.from(text).filter(ch => ch >= ' ' && ch !== '\x7F').join(''))
        else if (active === 'basic' && cursor === 0)
          basicForm.insert(text)
      },
      wheel(x, y, delta) {
        if (dialog)
          return
        if (y === layout.navY)
          return stepTab(delta)
        if (layout.sidebar && x >= layout.sidebar.x)
          focus = 'preview'
        else focus = 'editor'
        move(delta)
      },
    }
  })
}
