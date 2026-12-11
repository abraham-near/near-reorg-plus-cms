import { describe, expect, it } from 'vitest'
import { blogPosting, breadcrumbs, ldText, organization, website } from '@/lib/schema'
import { NEVER_INDEXED, og, OG_IMAGE } from '@/lib/site'
import { SOCIAL } from '@/lib/social'

// The technical SEO pass (Dec 9): every page shares with a picture, the blog's pictures can be fetched, structured data on every page.
describe('share cards', () => {
  it('give every page the site picture unless it brings its own', () => {
    expect(og({ url: '/protocol' }).images).toEqual([OG_IMAGE])
    expect(OG_IMAGE).toMatchObject({ alt: 'NEAR is private by design.', type: 'image/jpeg' })   // the file's size is Next's to read (the build)
  })
})

describe('robots', () => {
  it('lets crawlers fetch the blog pictures (/cms) and keeps the CMS and the explorations out', () => {
    expect(NEVER_INDEXED).not.toContain('/cms')
    expect(NEVER_INDEXED).toEqual(expect.arrayContaining(['/admin', '/api', '/extra', '/design-system']))
  })
})

describe('structured data', () => {
  it('names the organization with its socials, and the site as published by it', () => {
    const org = organization()
    expect(org['@type']).toBe('Organization')
    expect(org.sameAs).toEqual(SOCIAL.map(([, u]) => u))
    expect(website().publisher['@id']).toBe(org['@id'])
  })

  it('describes a post as a BlogPosting by NEAR, and its path as breadcrumbs', () => {
    const post = blogPosting({ slug: 'a-post', title: 'A </script> post', publishedAt: '2026-11-11T00:00:00.000Z', image: '/cms/a.webp', tags: ['AI'] })
    expect(post).toMatchObject({ '@type': 'BlogPosting', headline: 'A </script> post', dateModified: '2026-11-11T00:00:00.000Z', keywords: 'AI' })
    expect(post.author).toMatchObject({ '@type': 'Organization', name: 'NEAR' })
    expect(post.image?.[0]).toMatch(/\/cms\/a\.webp$/)
    expect(breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }]).itemListElement[1]).toMatchObject({ position: 2, name: 'Blog' })
    expect(ldText(post)).not.toContain('</script>')
  })
})
