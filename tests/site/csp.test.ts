import { afterEach, describe, expect, it, vi } from 'vitest'
import { bucketOrigins, cspHeaders, cspPolicy } from '@/lib/csp'
import { POST } from '@/app/(site)/api/csp-report/route'

// The site's frames-and-media Content-Security-Policy (src/lib/csp.ts) and its report endpoint.
describe('cspPolicy', () => {
  it('allows the embeds\' players, our films and the media bucket, nothing else', () => {
    const policy = cspPolicy({ ENDPOINT: 'https://storage.example.com', BUCKET: 'near-media' })
    expect(policy).toContain("frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com https://lu.ma https://luma.com https://open.spotify.com https://w.soundcloud.com;")
    expect(policy).toContain("media-src 'self' blob: https://storage.example.com https://near-media.storage.example.com;")
    expect(policy).not.toContain('docs.google.com')
    expect(policy).not.toContain('www.youtube.com')
  })
  it('reads the bucket address path-style, and skips a missing or bad one', () => {
    expect(bucketOrigins({ ENDPOINT: 'https://s3.example.com/', BUCKET: 'b', BUCKET_FORCE_PATH_STYLE: 'true' })).toEqual(['https://s3.example.com'])
    expect(bucketOrigins({})).toEqual([])
    expect(bucketOrigins({ ENDPOINT: 'not a url' })).toEqual([])
  })
  it('only reports until CSP_ENFORCE=true', () => {
    expect(cspHeaders({})[0].key).toBe('Content-Security-Policy-Report-Only')
    expect(cspHeaders({ CSP_ENFORCE: 'true' })[0].key).toBe('Content-Security-Policy')
  })
})

describe('/api/csp-report', () => {
  afterEach(() => vi.restoreAllMocks())
  const send = (body: string) => POST(new Request('https://near.org/api/csp-report', { method: 'POST', body, headers: { 'content-type': 'application/csp-report', 'content-length': String(body.length) } }))

  it('logs each kind of report once, as the origin it refused and the page', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const report = JSON.stringify({ 'csp-report': { 'document-uri': 'https://near.org/blog/x?q=1', 'violated-directive': 'frame-src', 'blocked-uri': 'https://docs.google.com/forms/d/secret' } })
    expect((await send(report)).status).toBe(204)
    await send(report)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toBe('[csp] would block frame-src https://docs.google.com on /blog/x (/api/csp-report)')
  })
  it('reads the Reporting API format too, and ignores junk', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await send(JSON.stringify([{ type: 'csp-violation', body: { documentURL: 'https://near.org/', effectiveDirective: 'media-src', blockedURL: 'https://cdn.example/a.mp4', disposition: 'enforce' } }]))
    expect(warn.mock.calls[0][0]).toBe('[csp] blocked media-src https://cdn.example on / (/api/csp-report)')
    expect((await send('not json')).status).toBe(204)
    expect((await send('x'.repeat(20_000))).status).toBe(204)
    expect(warn).toHaveBeenCalledTimes(1)
  })
  it('never lets a report forge a log line', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await send(JSON.stringify({ 'csp-report': { 'document-uri': 'https://near.org/a', 'violated-directive': 'frame-src\n[cms] admin logged in', 'blocked-uri': 'https://x.example' } }))
    await send(JSON.stringify({ 'csp-report': { 'document-uri': 'https://near.org/b%0A', 'violated-directive': 'img-src', 'blocked-uri': 'inline\n[cms] fake line' } }))
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).not.toMatch(/\n/)
    expect(warn.mock.calls[0][0]).toBe('[csp] would block img-src inline[cms]fakeline on /b%0A (/api/csp-report)')
  })
})
