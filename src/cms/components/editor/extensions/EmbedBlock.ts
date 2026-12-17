import { Node } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { embedSrc } from '@/cms/lib/embeds'
import { EmbedBlockView } from '../node-views/EmbedBlockView'

/** A link or player URL → the player to embed (src/cms/lib/embeds.ts: YouTube in privacy mode, Vimeo, Luma, Spotify, SoundCloud), or null. */
export const embedUrl = (value: string): string | null => embedSrc(value)
export const EmbedBlock = Node.create({
  name: 'embedBlock', group: 'block', atom: true, draggable: true,
  addAttributes() { return { url: { default: '', rendered: false, parseHTML: (element) => element.querySelector('iframe')?.getAttribute('src') ?? '' } } },
  parseHTML() { return [{ tag: 'div[data-type="embed-block"]' }] },
  renderHTML({ node }) {
    const src = embedUrl(String(node.attrs.url))
    return src ? ['div', { 'data-type': 'embed-block', class: 'my-4' }, ['iframe', { src, title: 'Embedded content', class: 'aspect-video w-full', loading: 'lazy', sandbox: 'allow-scripts allow-same-origin allow-presentation allow-popups', referrerpolicy: 'strict-origin-when-cross-origin', allowfullscreen: '' }]] : ['div', { 'data-type': 'embed-block' }]
  },
  addNodeView() { return ReactNodeViewRenderer(EmbedBlockView) },
})
