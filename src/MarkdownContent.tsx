import MarkdownIt from 'markdown-it'

const markdown = new MarkdownIt({
  breaks: true,
  html: false,
  linkify: false,
  typographer: false,
})

type MarkdownContentProps = {
  className?: string
  content: string
}

export function MarkdownContent({ className, content }: MarkdownContentProps) {
  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: markdown.render(content) }}
    />
  )
}
