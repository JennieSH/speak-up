import type { CardContent } from '../data/actions'
import type { Capture } from '../data/db'
import { tagOptions } from '../data/deck'

const LABELS = ['分類', '情境', '最自然', '其他說法', '關鍵字', '說明'] as const
type Label = (typeof LABELS)[number]

type Options = ReturnType<typeof tagOptions>

export function buildPrompt(
  { meaning, said, context }: Pick<Capture, 'meaning' | 'said' | 'context'>,
  options: Options = tagOptions([]),
): string {
  return `你是熟悉加拿大日常口語的英文老師。我剛剛有句話講不好，請教我怎麼自然地說。

我想表達：${meaning}
我當時說：${said || '（沒說出來）'}
當時情境：${context || '（沒有補充）'}

請完全照下面的格式回覆，保留【】標題，不要加其他內容：

【分類】從這幾個選一個：${options.map(([, name]) => name).join('、')}
【情境】用繁體中文描述情境和想達成的事，一到兩句，不要寫成可以逐字翻譯的句子
【最自然】最自然的英文說法，只要一種
【其他說法】1 到 3 種，每行一種，開頭用 -
【關鍵字】2 到 3 個英文關鍵字，用逗號分開
【說明】我錯在哪裡或要注意什麼語氣，繁體中文，兩句以內`
}

const clean = (text: string) =>
  text
    .replace(/```\w*/g, '')
    .replace(/\*\*/g, '')
    .trim()
const unquote = (text: string) => text.replace(/^["“](.*)["”]$/s, '$1').trim()

export function parseReply(reply: string, options: Options = tagOptions([])): { content: CardContent; missing: Label[] } {
  const headings = [...reply.matchAll(new RegExp(`【\\s*(${LABELS.join('|')})\\s*】(?:\\*\\*)?\\s*[:：]?`, 'g'))]
  const sections = new Map<Label, string>()
  headings.forEach((h, i) => {
    // 下一個標題前可能有 ** 或 #，一起去掉
    const body = reply.slice(h.index + h[0].length, headings[i + 1]?.index).replace(/[*#\s]+$/, '')
    sections.set(h[1] as Label, clean(body))
  })
  const get = (label: Label) => sections.get(label) ?? ''
  // 名稱可能互相包含，例如「旅遊」和「旅遊與交通」，取最長的
  const [tag] = options.filter(([, name]) => get('分類').includes(name)).sort((a, b) => b[1].length - a[1].length)[0] ?? []

  return {
    content: {
      tag: tag ?? 'other',
      situation: get('情境'),
      answer: unquote(get('最自然')),
      alternatives: get('其他說法')
        .split('\n')
        .map((line) => unquote(line.replace(/^\s*(?:[-*•]|\d+[.)、])\s*/, '')))
        .filter(Boolean),
      hints: get('關鍵字').split(/[,，、\n]/).map((h) => h.trim()).filter(Boolean),
      note: get('說明'),
    },
    missing: LABELS.filter((l) => !get(l)),
  }
}
