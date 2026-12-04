import { describe, expect, it } from 'vitest';
import {
  addDaysISO,
  addMonthsMinusOneDayISO,
  formatDate,
  formatINR,
  getDefaultRenewalStartDate,
} from '@/lib/formatters';
import { buildCsvContent, neutralizeCsvCell } from '@/lib/csv';

describe('formatINR', () => {
  it('formats numbers in Indian Rupee grouping', () => {
    expect(formatINR(1500)).toBe('₹1,500.00');
    expect(formatINR(140000)).toBe('₹1,40,000.00');
    expect(formatINR('2500.5')).toBe('₹2,500.50');
    expect(formatINR(null)).toBe('₹0.00');
  });
});

describe('IST date formatting & membership math', () => {
  it('formats YYYY-MM-DD as DD MMM YYYY without timezone drift', () => {
    expect(formatDate('2026-12-04')).toBe('04 Dec 2026');
    expect(formatDate('2026-01-01')).toBe('01 Jan 2026');
    expect(formatDate(null)).toBe('—');
  });

  it('computes end_date as start_date + duration_months - 1 day', () => {
    expect(addMonthsMinusOneDayISO('2026-01-01', 1)).toBe('2026-01-31');
    expect(addMonthsMinusOneDayISO('2026-01-31', 1)).toBe('2026-02-27');
    expect(addMonthsMinusOneDayISO('2026-03-01', 3)).toBe('2026-05-31');
    expect(addMonthsMinusOneDayISO('2026-12-04', 12)).toBe('2027-12-03');
  });

  it('defaults renewal start date to day after active end_date or today when expired', () => {
    expect(addDaysISO('2026-12-10', 1)).toBe('2026-12-11');
    expect(getDefaultRenewalStartDate('2026-12-10', '2026-12-04')).toBe('2026-12-11');
    expect(getDefaultRenewalStartDate('2026-11-20', '2026-12-04')).toBe('2026-12-04');
    expect(getDefaultRenewalStartDate(null, '2026-12-04')).toBe('2026-12-04');
  });
});

describe('CSV export neutralisation', () => {
  it('neutralises cells starting with =, +, -, or @', () => {
    expect(neutralizeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(neutralizeCsvCell('+123456')).toBe("'+123456");
    expect(neutralizeCsvCell('-100')).toBe("'-100");
    expect(neutralizeCsvCell('@cmd')).toBe("'@cmd");
    expect(neutralizeCsvCell('Aarav, Sharma')).toBe('"Aarav, Sharma"');
  });

  it('builds CRLF-separated CSV with safe quoting', () => {
    const csv = buildCsvContent(
      ['Name', 'Formula'],
      [['Diya', '=1+1']],
    );
    expect(csv).toBe("Name,Formula\r\nDiya,'=1+1");
  });
});
