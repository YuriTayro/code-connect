import { useState } from 'react'
import type { Comment } from '../../api/posts'
import { Avatar } from '../atoms/Avatar'
import { CommentForm } from '../molecules/CommentForm'

type CommentThreadProps = {
  comments: Comment[]
  canReply: boolean
  onReply: (parentId: string, body: string) => Promise<boolean>
}

export function CommentThread({ comments, canReply, onReply }: CommentThreadProps) {
  return (
    <ul className="flex flex-col divide-y divide-surface">
      {comments.map((comment) => (
        <Item key={comment.id} comment={comment} canReply={canReply} onReply={onReply} />
      ))}
    </ul>
  )
}

const button = 'cursor-pointer rounded hover:underline focus-visible:outline-2 focus-visible:outline-surface'

/** Um comentário e suas respostas: há um nível só. */
function Item({ comment, canReply, onReply }: Omit<CommentThreadProps, 'comments'> & { comment: Comment }) {
  const [open, setOpen] = useState(false)
  const [replying, setReplying] = useState(false)

  async function reply(body: string) {
    const sent = await onReply(comment.id, body)
    if (sent) {
      setReplying(false)
      setOpen(true)
    }
    return sent
  }

  return (
    <li className="flex flex-col items-start gap-2 py-4">
      <Body comment={comment} />
      {canReply && (
        <button
          type="button"
          aria-expanded={replying}
          onClick={() => setReplying(!replying)}
          className={`text-base font-semibold ${button}`}
        >
          Responder
        </button>
      )}
      {replying && (
        <div className="w-full">
          <CommentForm label={`Responder @${comment.author.handle}`} onSubmit={reply} />
        </div>
      )}
      {comment.replies.length > 0 && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={`flex items-center gap-2 text-xs ${button}`}
        >
          <span aria-hidden="true" className="w-8 border-t border-surface" />
          {open ? 'Ocultar respostas' : 'Ver respostas'}
        </button>
      )}
      {open && (
        <ul className="flex flex-col gap-4 pl-10">
          {comment.replies.map((answer) => (
            <li key={answer.id}>
              <Body comment={answer} />
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

function Body({ comment }: { comment: Comment }) {
  return (
    <div className="flex min-w-0 items-start gap-2 text-base">
      <Avatar name={comment.author.name} />
      <p className="min-w-0 pt-1 break-words wrap-anywhere">
        <span className="mr-2 font-semibold">@{comment.author.handle}</span>
        <span className="whitespace-pre-line">{comment.body}</span>
      </p>
    </div>
  )
}
