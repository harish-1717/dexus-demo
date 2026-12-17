import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/firebase/firebase', () => ({
  db: null,
  isFirebaseConfigured: false,
}));

import { EVENTS, DEFAULT_EVENTS_SEED, EVENT_ENQUIRY_CONTACTS } from '../src/data/symposiumData';
import { normalizeEvent } from '../src/firebase/firestore';

describe('DEXUS 7 Events Details & Enquiry Contacts', () => {
  it('provides all 7 official events with enquiry numbers 8838776711 and 7904907825', () => {
    expect(EVENTS).toHaveLength(7);
    expect(DEFAULT_EVENTS_SEED).toHaveLength(7);
    expect(EVENT_ENQUIRY_CONTACTS).toEqual(['8838776711', '7904907825']);

    EVENTS.forEach((ev) => {
      const normalized = normalizeEvent({ id: ev.id, name: ev.name });
      expect(normalized.enquiries).toEqual(['8838776711', '7904907825']);
    });
  });

  it('upgrades legacy DIGITAL DETECTIVES Firestore doc to TREASURE HUNT with mobile/QR instructions', () => {
    const normalized = normalizeEvent({
      id: 'digital-detectives',
      name: 'DIGITAL DETECTIVES',
      rules: ['Old rule'],
    });
    expect(normalized.name).toBe('TREASURE HUNT');
    expect(normalized.bringRequirement?.badge).toMatch(/1 Phone/i);
    expect(normalized.instructions).toEqual([
      'Bring your mobile phone for QR code scanning.',
      'Only ONE phone per team is sufficient.',
    ]);
  });

  it('keeps HUMAN VS AI as primary name, THINK BEYOND AI as alternative, and distinguishes 1h vs 15m', () => {
    const normalized = normalizeEvent({ id: 'human-vs-ai', name: 'HUMAN VS AI' });
    expect(normalized.name).toBe('HUMAN VS AI');
    expect(normalized.alternativeName).toBe('THINK BEYOND AI');
    expect(normalized.tagline).toBe('AI Gives the Start. Humans Take It Further!');
    expect(normalized.duration).toBe('1 Hour');
    expect(normalized.writingDuration).toBe('15 Minutes');
    expect(normalized.instructions).toHaveLength(6);
    expect(normalized.objective).toBeTruthy();
  });

  it('configures Prompt Wars with two independent 15-minute rounds and AI Prompting alt name', () => {
    const normalized = normalizeEvent({ id: 'prompt-wars', name: 'PROMPT WARS' });
    expect(normalized.alternativeName).toBe('AI Prompting');
    expect(normalized.rounds).toHaveLength(2);
    expect(normalized.rounds[0].title).toContain('Round 1');
    expect(normalized.rounds[0].duration).toBe('15 Minutes');
    expect(normalized.rounds[1].title).toContain('Round 2');
    expect(normalized.rounds[1].duration).toBe('15 Minutes');
  });

  it('configures Pixel Perfect (9 conditions), Innovator Auction (flow + 7 steps), and Python Clash (1 Hour + Python ONLY)', () => {
    const pixel = normalizeEvent({ id: 'pixel-perfect', name: 'PIXEL PERFECT' });
    expect(pixel.alternativeName).toBe('AI Image Generation');
    expect(pixel.conditions).toHaveLength(9);
    expect(pixel.restrictions).toHaveLength(3);

    const auction = normalizeEvent({ id: 'innovator-auction', name: 'INNOVATOR AUCTION' });
    expect(auction.alternativeName).toBe('Tech Auction');
    expect(auction.processFlow).toEqual([
      'Problem Statement',
      'Technology Auction',
      'Solution Planning',
      'Presentation',
    ]);
    expect(auction.instructions).toHaveLength(7);

    const py = normalizeEvent({ id: 'python-clash', name: 'PYTHON CLASH' });
    expect(py.alternativeName).toBe('Software Contest');
    expect(py.duration).toBe('1 Hour');
    expect(py.languageRestriction).toBe('Python ONLY');
    expect(py.importantNotice).toContain('provided online coding environment');
    expect(py.instructions).toHaveLength(6);
  });

  it('preserves AI Director original rules & topics unchanged while adding alternative name & enquiries', () => {
    const aiDir = normalizeEvent({ id: 'ai-director', name: 'AI DIRECTOR' });
    expect(aiDir.name).toBe('AI DIRECTOR');
    expect(aiDir.alternativeName).toBe('AI Video Generation');
    expect(aiDir.topics).toEqual([
      'Earth was Never Home.',
      'The Last Human.',
      'When AI Learned to Dream.',
      'The Perfect World',
    ]);
    expect(aiDir.rules).toHaveLength(6);
    expect(aiDir.rules[4]).toBe('Final video duration must not exceed 90 seconds.');
    expect(aiDir.rules[5]).toBe('The completed video must be submitted on or before 20.12.2026.');
    expect(aiDir.enquiries).toEqual(['8838776711', '7904907825']);
  });
});
