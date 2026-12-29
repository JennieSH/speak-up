import { expect, test } from 'vitest'
import { tagOptions } from '../data/deck'
import { buildPrompt, parseReply } from './prompt'

const REPLY = `【分類】租屋與寄宿家庭
【情境】你想問室友能不能借用吹風機。
【最自然】Could I borrow your hair dryer?
【其他說法】
- Mind if I use your hair dryer?
- Do you have a hair dryer I could use?
【關鍵字】borrow, hair dryer
【說明】borrow 是借入，lend 是借出。`

const EXPECTED = {
  tag: 'housing',
  situation: '你想問室友能不能借用吹風機。',
  answer: 'Could I borrow your hair dryer?',
  alternatives: ['Mind if I use your hair dryer?', 'Do you have a hair dryer I could use?'],
  hints: ['borrow', 'hair dryer'],
  note: 'borrow 是借入，lend 是借出。',
}

test('拆解標準格式', () => {
  expect(parseReply(REPLY)).toEqual({ content: EXPECTED, missing: [] })
})

test('容忍 AI 多加的前言、粗體、冒號、編號和引號', () => {
  const messy = `好的，這是整理結果：

\`\`\`
**【分類】** 租屋與寄宿家庭

### **【情境】**：你想問室友能不能借用吹風機。

**【最自然】**
"Could I borrow your hair dryer?"

**【其他說法】**
1. **Mind if I use your hair dryer?**
2. “Do you have a hair dryer I could use?”

**【關鍵字】** borrow、hair dryer

**【說明】** borrow 是借入，lend 是借出。
\`\`\``
  expect(parseReply(messy)).toEqual({ content: EXPECTED, missing: [] })
})

test('缺少的欄位留空並列出來', () => {
  const { content, missing } = parseReply('【最自然】See you!')
  expect(content).toMatchObject({ tag: 'other', answer: 'See you!', situation: '', alternatives: [] })
  expect(missing).toEqual(['分類', '情境', '其他說法', '關鍵字', '說明'])
  expect(parseReply('完全不同的格式').missing).toHaveLength(6)
})

test('prompt 帶入內容，沒填的有預設文字', () => {
  const prompt = buildPrompt({ meaning: '想借吹風機', said: '', context: '' })
  expect(prompt).toContain('我想表達：想借吹風機')
  expect(prompt).toContain('（沒說出來）')
})

test('自訂分類會放進 prompt，名稱互相包含時選最長的', () => {
  const options = tagOptions(['my:旅遊', 'my:工作面試'])
  expect(buildPrompt({ meaning: 'x', said: '', context: '' }, options)).toContain('旅遊、工作面試、其他')
  expect(parseReply('【分類】工作面試', options).content.tag).toBe('my:工作面試')
  expect(parseReply('【分類】旅遊與交通', options).content.tag).toBe('travel')
  expect(parseReply('【分類】旅遊', options).content.tag).toBe('my:旅遊')
})
