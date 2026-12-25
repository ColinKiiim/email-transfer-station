/** @vitest-environment jsdom */

import { describe, expect, it, vi } from 'vitest'

import { buildForwardModel, buildReplyModel, prefillDraft } from '../mail-actions'

describe('prefillDraft', () => {
    const empty = () => ({ fromName: '', toName: '', toMail: '', subject: '', contentType: 'text', content: '' })
    const reply = { toMail: 'mei@example.test', subject: 'Re: hi', contentType: 'rich', content: '<p><br></p>' }

    it('asks before replacing what the user wrote, and keeps it on no', async () => {
        const draft = { ...empty(), content: 'half a message' }
        const ask = vi.fn().mockResolvedValue(false)
        expect(await prefillDraft(draft, reply, ask)).toBe(false)
        expect(draft.content).toBe('half a message')
        ask.mockResolvedValue(true)
        expect(await prefillDraft(draft, reply, ask)).toBe(true)
        expect(draft).toMatchObject(reply)
    })

    it('does not ask for an empty page or an untouched prefill', async () => {
        const ask = vi.fn()
        const draft = { ...empty(), content: '<p><br></p>' }
        await prefillDraft(draft, reply, ask)
        await prefillDraft(draft, { ...reply, subject: 'Re: other' }, ask)
        expect(ask).not.toHaveBeenCalled()
        expect(draft.subject).toBe('Re: other')
    })
})

describe('reply and forward mail HTML boundary', () => {
    const maliciousMail = {
        source: 'Attacker <attacker@example.test>',
        subject: 'unsafe content',
        message: [
            '<p>kept body</p>',
            '<script>alert(1)</script>',
            '<img src="https://tracker.example/pixel" onerror="alert(2)">',
            '<a href="javascript:alert(3)">bad</a>',
            '<a href="https://safe.example">safe</a>',
        ].join(''),
    }

    it('copies only sanitized received HTML into a reply', () => {
        const reply = buildReplyModel(maliciousMail, 'Reply')

        expect(reply.toName).toBe('Attacker')
        expect(reply.toMail).toBe('attacker@example.test')
        expect(reply.content).toContain('<p>kept body</p>')
        expect(reply.content).toContain('src="https://tracker.example/pixel"')
        expect(reply.content).toContain('referrerpolicy="no-referrer"')
        expect(reply.content).toContain('rel="noopener noreferrer nofollow"')
        expect(reply.content).not.toMatch(/<script|onerror|javascript:/i)
    })

    it('copies only sanitized received HTML into a forward', () => {
        const forward = buildForwardModel(maliciousMail, 'Forward')

        expect(forward.contentType).toBe('html')
        expect(forward.content).toContain('<p>kept body</p>')
        expect(forward.content).toContain('src="https://tracker.example/pixel"')
        expect(forward.content).not.toMatch(/<script|onerror|javascript:/i)
    })

    it('HTML-escapes received plain text before rich composition', () => {
        const reply = buildReplyModel({
            source: 'sender@example.test',
            subject: 'plain',
            text: '<img src=x onerror=alert(1)> & text',
        }, 'Reply')

        expect(reply.content).toContain('&lt;img src=x onerror=alert(1)&gt; &amp; text')
        expect(reply.content).not.toContain('<img')
    })
})
