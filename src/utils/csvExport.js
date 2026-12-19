function sanitizeSpreadsheetText(value) {
  const str = Array.isArray(value) ? value.join(' | ') : String(value ?? '');
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  const safe = sanitizeSpreadsheetText(value);
  return `"${safe.replace(/"/g, '""')}"`;
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildReportRows(registrations, reportType = 'overall') {
  if (reportType === 'participants') {
    const headers = [
      'Registration ID',
      'Event',
      'Category',
      'College',
      'Department',
      'Lot Name',
      'Team Name',
      'Participant Name',
      'Phone',
      'Payment Mode',
      'Payment Status',
      'Registration Status',
    ];
    const rows = [];
    registrations.forEach((r) => {
      const members = Array.isArray(r.members) && r.members.length > 0
        ? r.members
        : [{ name: r.participantName || r.userName || '', phone: r.mobile || '' }];
      const paymentModeLabel =
        String(r.paymentMode || '').trim().toLowerCase() === 'offline' ? 'Offline' : 'Online';
      members.forEach((m) => {
        rows.push([
          r.registrationId,
          r.eventName || (r.selectedEvents || []).join(' | '),
          r.eventCategory || '',
          r.collegeName || '',
          r.departmentName || r.department || '',
          r._resolvedLotName || r.lotName || 'Not Assigned',
          r.teamName || '',
          m.name || '',
          m.phone || '',
          paymentModeLabel,
          r.paymentStatus || 'pending',
          r.registrationStatus || 'pending',
        ]);
      });
    });
    return { headers, rows };
  }

  const headers = [
    'Registration ID',
    'College Name',
    'Department',
    'Lot Name',
    'Team Name',
    'Event Name',
    'Category',
    'User Name',
    'User Email',
    'Members',
    'Participant Count',
    'Total Amount (INR)',
    'Payment Mode',
    'Transaction ID',
    'Payment Status',
    'Registration Status',
    'Created At',
  ];

  const rows = registrations.map((r) => {
    const membersText = Array.isArray(r.members)
      ? r.members
          .map((m) => {
            const indProg = m.individualProgramme || m.programme;
            return `${m.name}${indProg ? ` [${indProg}]` : ''} (${m.phone})`;
          })
          .join(' | ')
      : `${r.participantName || ''} (${r.mobile || ''})`;
    return [
      r.registrationId,
      r.collegeName || '',
      r.departmentName || r.department || '',
      r._resolvedLotName || r.lotName || 'Not Assigned',
      r.teamName || '',
      r.eventName || (Array.isArray(r.selectedEvents) ? r.selectedEvents.join(' | ') : ''),
      r.eventCategory || '',
      r.userName || r.participantName || '',
      r.userEmail || r.email || '',
      membersText,
      r.participantCount || (Array.isArray(r.members) ? r.members.length : 1),
      r.totalAmount ?? r.registrationFee ?? 0,
      String(r.paymentMode || '').trim().toLowerCase() === 'offline' ? 'Offline' : 'Online',
      r.transactionId || '',
      r.paymentStatus || 'pending',
      r.registrationStatus || 'pending',
      r.createdAtIso || (r.createdAt?.toDate ? r.createdAt.toDate().toISOString() : r.createdAt || ''),
    ];
  });

  return { headers, rows };
}

export function exportRegistrationsCsv(registrations, filename = 'dexus-2k26-registrations.csv', reportType = 'overall') {
  // Preserve legacy signature behavior for existing unit tests when legacy fields are passed
  const isLegacy = registrations.some((r) => Array.isArray(r.selectedEvents) && !r.eventName);
  let headers;
  let rows;

  if (isLegacy && reportType === 'overall') {
    headers = [
      'Registration ID',
      'Participant Name',
      'Email',
      'Mobile',
      'Department',
      'Year of Study',
      'College Name',
      'College Location',
      'College Contact',
      'Selected Events',
      'Registration Fee (INR)',
      'Payment Status',
      'Registration Status',
      'Transaction ID',
      'Created At',
    ];
    rows = registrations.map((r) => [
      r.registrationId,
      r.participantName,
      r.email,
      r.mobile,
      r.department,
      r.year,
      r.collegeName,
      r.collegeLocation || '',
      r.collegeContact || '',
      r.selectedEvents || [],
      r.registrationFee ?? 200,
      r.paymentStatus || 'Pending',
      r.registrationStatus || 'Submitted',
      r.transactionId || '',
      r.createdAtIso || (r.createdAt?.toDate ? r.createdAt.toDate().toISOString() : r.createdAt || ''),
    ]);
  } else {
    ({ headers, rows } = buildReportRows(registrations, reportType));
  }

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function exportRegistrationsExcel(registrations, filename = 'dexus-2k26-registrations.xls', reportType = 'overall') {
  const { headers, rows } = buildReportRows(registrations, reportType);
  const headerXml = `<Row>${headers
    .map((h) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`)
    .join('')}</Row>`;

  const bodyXml = rows
    .map(
      (row) =>
        `<Row>${row
          .map((cell) => {
            const isNum = typeof cell === 'number' && !Number.isNaN(cell);
            const safeCell = isNum ? cell : sanitizeSpreadsheetText(cell);
            return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${escapeXml(safeCell)}</Data></Cell>`;
          })
          .join('')}</Row>`
    )
    .join('');

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header">
   <Font ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#070E23" ss:Pattern="Solid"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="DEXUS 2K26">
  <Table>${headerXml}${bodyXml}</Table>
 </Worksheet>
</Workbook>`;

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function exportLotAllocationsCsv(allocations = [], filename = 'dexus-2k26-lot-allocations.csv') {
  const headers = ['DEXUS ID', 'Lot Name', 'College', 'Department', 'Status', 'Assigned At'];
  const rows = allocations.map((a) => [
    a.dexusNumber || '',
    a.lotName || '',
    a.collegeName || '',
    a.departmentName || '',
    a.allocationStatus || 'allocated',
    a.assignedAtIso || '',
  ]);
  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');
  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}
