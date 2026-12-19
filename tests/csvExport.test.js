import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  exportRegistrationsCsv,
  exportRegistrationsExcel,
  buildReportRows,
} from '../src/utils/csvExport';

describe('CSV Export Safety', () => {
  let capturedBlob = null;

  beforeEach(() => {
    capturedBlob = null;
    globalThis.Blob = class MockBlob {
      constructor(parts, opts) {
        this.parts = parts;
        this.type = opts?.type;
        capturedBlob = parts.join('');
      }
    };
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock');
    globalThis.URL.revokeObjectURL = vi.fn();
    globalThis.document = {
      createElement: vi.fn(() => ({
        setAttribute: vi.fn(),
        click: vi.fn(),
      })),
      body: {
        appendChild: vi.fn(),
        removeChild: vi.fn(),
      },
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('escapes formula injection characters and formats multi-event arrays', () => {
    exportRegistrationsCsv([
      {
        registrationId: 'DX26-ABC123',
        participantName: '=HYPERLINK("evil")',
        email: 'student@anjac.edu.in',
        mobile: '9876543210',
        department: 'Data Science',
        year: '2nd Year UG',
        collegeName: 'ANJAC, Sivakasi',
        selectedEvents: ['python-clash', 'ai-director'],
        registrationFee: 200,
        paymentStatus: 'Pending',
        registrationStatus: 'Submitted',
        transactionId: 'TXN123456',
      },
    ]);

    expect(capturedBlob).toContain(`"'=HYPERLINK(""evil"")"`);
    expect(capturedBlob).toContain(`"python-clash | ai-director"`);
  });

  it('includes Lot Name right after Department and falls back to Not Assigned', () => {
    const { headers, rows } = buildReportRows([
      {
        registrationId: 'DX26-LOT001',
        collegeName: 'Mepco College',
        departmentName: 'MCA',
        _resolvedLotName: 'PHOENIX',
        teamName: 'Team Alpha',
        eventName: 'Python Clash',
        members: [{ name: 'Arun', phone: '9876543210' }],
        totalAmount: 200,
      },
      {
        registrationId: 'DX26-NOLOT1',
        collegeName: 'Test College',
        departmentName: 'CS',
        eventName: 'Prompt Wars',
        members: [{ name: 'Divya', phone: '9876543211' }],
        totalAmount: 400,
      },
    ]);

    const deptIdx = headers.indexOf('Department');
    expect(deptIdx).toBeGreaterThan(-1);
    expect(headers[deptIdx + 1]).toBe('Lot Name');
    expect(rows[0][deptIdx + 1]).toBe('PHOENIX');
    expect(rows[1][deptIdx + 1]).toBe('Not Assigned');
  });

  it('exports Payment Mode for online and offline registrations without null transaction IDs', () => {
    const { headers, rows } = buildReportRows([
      {
        registrationId: 'DX26-ONL001',
        collegeName: 'ANJAC',
        departmentName: 'B.Sc CS',
        eventName: 'Python Clash',
        members: [{ name: 'Arun', phone: '9876543210' }],
        totalAmount: 200,
        paymentMode: 'online',
        transactionId: 'UTR123456',
      },
      {
        registrationId: 'DX26-OFF001',
        collegeName: 'Mepco',
        departmentName: 'MCA',
        eventName: 'Prompt Wars',
        members: [{ name: 'Divya', phone: '9876543211' }],
        totalAmount: 200,
        paymentMode: 'offline',
        transactionId: null,
      },
    ]);

    const modeIdx = headers.indexOf('Payment Mode');
    const txIdx = headers.indexOf('Transaction ID');
    expect(modeIdx).toBeGreaterThan(-1);
    expect(rows[0][modeIdx]).toBe('Online');
    expect(rows[0][txIdx]).toBe('UTR123456');
    expect(rows[1][modeIdx]).toBe('Offline');
    expect(rows[1][txIdx]).toBe('');
  });

  it('neutralizes spreadsheet formula injection in Excel (.xls) XML exports', () => {
    exportRegistrationsExcel([
      {
        registrationId: 'DX26-XLS001',
        collegeName: '=cmd|"/C calc"!A0',
        departmentName: '+SUM(A1:A2)',
        eventName: 'Python Clash',
        members: [{ name: '@evil', phone: '9876543210' }],
        totalAmount: 200,
      },
    ]);

    expect(capturedBlob).toContain('&apos;=cmd|&quot;/C calc&quot;!A0');
    expect(capturedBlob).toContain('&apos;+SUM(A1:A2)');
    expect(capturedBlob).toContain('&apos;@evil');
  });
});
