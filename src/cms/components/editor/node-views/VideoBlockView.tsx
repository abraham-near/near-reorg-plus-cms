'use client'

import { useRef, useState } from 'react'
import { NodeViewWrapper, useEditorState, type NodeViewProps } from '@tiptap/react'
import MediaPickerModal from '@/cms/components/media/MediaPickerModal'
import { ownMediaPath } from '@/cms/lib/embeds'
import { FLUSH_EDITOR_EVENT } from '../extensions/slash-items'

/** A Video block: the video of our library, its caption, and buttons to change or remove it. */
export function VideoBlockView({ node, editor, updateAttributes, deleteNode }: NodeViewProps) {
  const editable = useEditorState({ editor, selector: ({ editor: current }) => current.isEditable })
  const src = ownMediaPath(String(node.attrs.src), 'video')
  const poster = ownMediaPath(node.attrs.poster, 'image')
  // a new block (from the slash menu) opens the library at once; closing it without a choice removes the empty block
  const [picking, setPicking] = useState(!src && editor.isEditable)
  // the picker calls onClose right after onSelect: this says a video was chosen, so the block stays
  const chosen = useRef(false)
  return <NodeViewWrapper className="my-4 rounded-lg border p-3" contentEditable={false} data-drag-handle="">
    {src
      ? <video src={src} poster={poster ?? undefined} controls preload="metadata" playsInline className="w-full rounded bg-black" />
      : <p className="text-sm text-muted-foreground">No video chosen.</p>}
    {editable
      ? <input aria-label="Video caption" placeholder="Caption (optional)" className="mt-2 block w-full rounded border bg-background p-2 text-sm"
          value={String(node.attrs.caption ?? '')} onChange={(event) => updateAttributes({ caption: event.target.value })}
          onBlur={() => editor.view.dom.dispatchEvent(new CustomEvent(FLUSH_EDITOR_EVENT))} />
      : node.attrs.caption ? <p className="mt-2 text-sm text-muted-foreground">{String(node.attrs.caption)}</p> : null}
    {editable && <div className="mt-2 flex gap-4 text-sm">
      <button type="button" className="underline" onClick={() => setPicking(true)}>{src ? 'Change video' : 'Choose video'}</button>
      <button type="button" className="underline" onClick={deleteNode}>Remove video</button>
    </div>}
    <MediaPickerModal open={picking} kind="video" onClose={() => { setPicking(false)
      if (!src && !chosen.current) deleteNode() }} onSelect={(picked, items) => {
      const url = ownMediaPath(Array.isArray(picked) ? picked[0] : picked, 'video')
      if (!url) return
      chosen.current = true
      updateAttributes({ src: url, poster: ownMediaPath(items[0]?.posterUrl, 'image') })
    }} />
  </NodeViewWrapper>
}
