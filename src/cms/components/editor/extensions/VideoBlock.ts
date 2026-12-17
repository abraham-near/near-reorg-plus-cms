import { Node } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { ownMediaPath } from '@/cms/lib/embeds'
import { VideoBlockView } from '../node-views/VideoBlockView'

const videoOf = (element: HTMLElement) => (element.tagName === 'VIDEO' ? element : element.querySelector('video'))
/** the video's file: its src, or its first source's */
const fileOf = (video: Element | null) => ownMediaPath(video?.getAttribute('src') || video?.querySelector('source[src]')?.getAttribute('src'), 'video')

/**
 * A video of our own media library in the body: <figure data-type="video"><video src="/cms/…" poster controls></video><figcaption>…</figcaption></figure>.
 * Only MP4/WebM from the library (src/cms/lib/embeds.ts); YouTube and Vimeo go in an Embed block. A bare <video> of ours (older posts)
 * opens as one too; any other <video> is left to the HTML block, whose sanitizer drops what is not ours.
 */
export const VideoBlock = Node.create({
  name: 'videoBlock', group: 'block', atom: true, draggable: true,
  addAttributes() {
    return {
      src: { default: '', rendered: false, parseHTML: (element) => fileOf(videoOf(element)) ?? '' },
      poster: { default: null, rendered: false, parseHTML: (element) => ownMediaPath(videoOf(element)?.getAttribute('poster'), 'image') },
      caption: { default: '', rendered: false, parseHTML: (element) => element.querySelector('figcaption')?.textContent?.trim() ?? '' },
    }
  },
  parseHTML() {
    // above the HTML block (priority 1000), which takes any other figure or video
    return [
      { tag: 'figure[data-type="video"]', priority: 1100, getAttrs: (element) => (fileOf(videoOf(element)) ? null : false) },
      { tag: 'video', priority: 1100, getAttrs: (element) => (fileOf(element) ? null : false) },
    ]
  },
  renderHTML({ node }) {
    const src = ownMediaPath(String(node.attrs.src), 'video')
    if (!src) return ['div', { 'data-type': 'video-empty' }]
    const poster = ownMediaPath(node.attrs.poster, 'image')
    const caption = String(node.attrs.caption || '').trim()
    const video = ['video', { src, ...(poster ? { poster } : {}), controls: '', preload: 'metadata', playsinline: '' }] as const
    return caption ? ['figure', { 'data-type': 'video' }, video, ['figcaption', {}, caption]] : ['figure', { 'data-type': 'video' }, video]
  },
  addNodeView() { return ReactNodeViewRenderer(VideoBlockView) },
})
