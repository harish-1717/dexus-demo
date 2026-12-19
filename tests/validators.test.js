import { describe, expect, it } from 'vitest';
import {
  formatMobile,
  validateCollegeStep,
  validateEventsStep,
  validateImageFile,
  validateParticipantStep,
  validatePaymentStep,
  validateTeamMembersStep,
} from '../src/utils/validators';
import { calculateRegistrationTotal } from '../src/firebase/firestore';
import {
  generateRegistrationId,
  normalizeCollegeSlug,
} from '../src/utils/idGenerator';

describe('DEXUS 2K26 Validators & Utilities', () => {
  it('generates valid DX26-XXXXXX registration IDs', () => {
    const id = generateRegistrationId();
    expect(id).toMatch(/^DX26-[A-Z0-9]{6}$/);
  });

  it('normalizes college slugs cleanly', () => {
    expect(normalizeCollegeSlug('Ayya Nadar Janaki Ammal College, Sivakasi')).toBe(
      'ayya-nadar-janaki-ammal-college-sivakasi'
    );
  });

  it('formats 10-digit mobile numbers', () => {
    expect(formatMobile('+91 98765 43210')).toBe('9876543210');
  });

  it('validates participant step with eligible departments', () => {
    const valid = validateParticipantStep({
      participantName: 'Arjun Kumar',
      email: 'arjun@anjac.edu.in',
      mobile: '9876543210',
      department: 'Data Science',
      year: '2nd Year UG',
      collegeName: 'Ayya Nadar Janaki Ammal College',
    });
    expect(valid).toEqual({});

    const invalidDept = validateParticipantStep({
      participantName: 'Arjun Kumar',
      email: 'arjun@anjac.edu.in',
      mobile: '9876543210',
      department: 'Mechanical Engineering',
      year: '2nd Year UG',
      collegeName: 'Ayya Nadar Janaki Ammal College',
    });
    expect(invalidDept.department).toBeDefined();
  });

  it('validates college step', () => {
    expect(
      validateCollegeStep({
        collegeName: 'ANJAC',
        collegeLocation: 'Sivakasi',
        collegeContact: 'hodds@anjac.edu.in',
      })
    ).toEqual({});

    expect(
      validateCollegeStep({
        collegeName: 'A',
        collegeLocation: '',
        collegeContact: '',
      })
    ).toHaveProperty('collegeLocation');
  });

  it('validates multi-event selection step', () => {
    expect(validateEventsStep([])).toHaveProperty('selectedEvents');
    expect(validateEventsStep(['python-clash', 'prompt-wars'])).toEqual({});
  });

  it('validates payment Transaction ID and image file checks without screenshot upload requirement', () => {
    expect(validatePaymentStep({ transactionId: '123' })).toHaveProperty('transactionId');

    expect(validatePaymentStep({ transactionId: 'UPI4358901234' })).toEqual({});

    expect(validateImageFile({ type: 'application/pdf', size: 1000 }, 'Logo')).toContain(
      'PNG, JPG, or WebP'
    );
    expect(validateImageFile({ type: 'image/png', size: 6 * 1024 * 1024 }, 'Logo')).toContain(
      'smaller than 5 MB'
    );
  });

  it('validates dynamic team members, allows identical names, checks duplicate phones & participantIds, and calculates totals', () => {
    const teamEvent = { teamBased: true, minMembers: 2, maxMembers: 3 };
    const dupPhoneErr = validateTeamMembersStep({
      teamName: 'Cyber Squad',
      members: [
        { name: 'Alice', phone: '9876543210' },
        { name: 'Bob', phone: '9876543210' },
      ],
      event: teamEvent,
    });
    expect(dupPhoneErr.memberErrors[1].phone).toContain('Duplicate');

    const validTeam = validateTeamMembersStep({
      teamName: 'Cyber Squad',
      members: [
        { name: 'Alice', phone: '9876543210' },
        { name: 'Bob', phone: '9876543211' },
      ],
      event: teamEvent,
    });
    expect(validTeam).toEqual({});

    const sameNameValid = validateTeamMembersStep({
      members: [
        { participantId: 'PRT-AA11', name: 'Arun', phone: '9876543210' },
        { participantId: 'PRT-BB22', name: 'Arun', phone: '9876543211' },
        { participantId: 'PRT-CC33', name: 'Kumar', phone: '9876543212' },
      ],
      event: teamEvent,
    });
    expect(sameNameValid).toEqual({});

    const samePidErr = validateTeamMembersStep({
      members: [
        { participantId: 'PRT-AA11', name: 'Arun', phone: '9876543210' },
        { participantId: 'PRT-AA11', name: 'Arun', phone: '9876543211' },
      ],
      event: teamEvent,
    });
    expect(samePidErr.memberErrors[1].participantId).toBeDefined();

    expect(
      calculateRegistrationTotal({ pricingModel: 'per_person', unitFee: 150, participantCount: 3 })
    ).toBe(450);
    expect(
      calculateRegistrationTotal({ pricingModel: 'per_team', unitFee: 500, participantCount: 3 })
    ).toBe(500);
  });

  it('validates online vs offline payment modes and optional offline transactionId', () => {
    // Online requires valid transactionId
    expect(validatePaymentStep({ paymentMode: 'online', transactionId: '' })).toHaveProperty('transactionId');
    expect(validatePaymentStep({ paymentMode: 'online', transactionId: '123' })).toHaveProperty('transactionId');
    expect(validatePaymentStep({ paymentMode: 'online', transactionId: 'UPI4358901234' })).toEqual({});

    // Offline allows empty or optional transactionId
    expect(validatePaymentStep({ paymentMode: 'offline', transactionId: '' })).toEqual({});
    expect(validatePaymentStep({ paymentMode: 'offline', transactionId: null })).toEqual({});
    expect(validatePaymentStep({ paymentMode: 'offline', transactionId: 'CASH-101' })).toEqual({});

    // Invalid payment mode rejected
    expect(validatePaymentStep({ paymentMode: 'crypto', transactionId: 'UPI4358901234' })).toHaveProperty('paymentMode');
  });
});
