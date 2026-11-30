import type { ReactNode } from 'react'

const TOKEN = /(\*\*[^*]+\*\*|__[^_]+__|\[[^\]]+\]\([^)\s]+\)|#\(https?:[^)\s]+\))/g

function youtubeWatchUrl(embed: string) {
  const m = embed.match(/embed\/([\w-]+)/)
  return m ? `https://www.youtube.com/watch?v=${m[1]}` : embed
}

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let i = 0
  for (const m of text.matchAll(TOKEN)) {
    const tok = m[0]
    const idx = m.index ?? 0
    if (idx > last) out.push(text.slice(last, idx))
    const key = `${keyBase}-${i++}`
    if (tok.startsWith('**') || tok.startsWith('__')) {
      out.push(<strong key={key}>{tok.slice(2, -2)}</strong>)
    } else if (tok.startsWith('#(')) {
      out.push(
        <a key={key} className="video-link" href={youtubeWatchUrl(tok.slice(2, -1))} target="_blank" rel="noreferrer">
          ▶ Відеопояснення
        </a>,
      )
    } else {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (lm) {
        out.push(
          <a key={key} href={lm[2]} target="_blank" rel="noreferrer">
            {lm[1]}
          </a>,
        )
      }
    }
    last = idx + tok.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ text }: { text: string }) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
  return (
    <div className="md">
      {paragraphs.map((p, pi) => {
        const lines = p.split('\n')
        return (
          <p key={pi}>
            {lines.map((line, li) => (
              <span key={li}>
                {li > 0 && <br />}
                {inline(line.trim(), `${pi}-${li}`)}
              </span>
            ))}
          </p>
        )
      })}
    </div>
  )
}
