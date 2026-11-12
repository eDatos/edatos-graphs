import { formatNumber, parseTitle, titleColumns } from './parseUtils';

// Intl uses non breaking spaces as group and compact separators, and which one
// it picks depends on the ICU version bundled with the runtime
const normalize = (value) => value.replace(/\s/g, ' ');

describe('formatNumber', () => {
  it('keeps the same number of decimals on every compact label', () => {
    expect(normalize(formatNumber(1234, 'compact', 'es', 0))).toBe('1 mil');
    expect(normalize(formatNumber(12345, 'compact', 'es', 0))).toBe('12 mil');
    expect(normalize(formatNumber(123456, 'compact', 'es', 0))).toBe('123 mil');
    expect(normalize(formatNumber(1234, 'compact', 'es', 1))).toBe('1,2 mil');
  });

  it('pads the standard notation up to the given decimals', () => {
    expect(normalize(formatNumber(1234, 'standard', 'es', 1))).toBe('1.234,0');
    expect(normalize(formatNumber(1234.56, 'standard', 'es', 1))).toBe(
      '1.234,6'
    );
    expect(normalize(formatNumber(1234.56, 'standard', 'es', 0))).toBe('1.235');
  });

  it('clamps the decimals to the range accepted by Intl', () => {
    expect(normalize(formatNumber(1234, 'standard', 'es', -1))).toBe('1.234');
    expect(() => formatNumber(1234, 'standard', 'es', 99)).not.toThrow();
    expect(normalize(formatNumber(1234, 'standard', 'es', 99))).toBe(
      '1.234,00000000000000000000'
    );
  });

  it('pins compact to one decimal when no decimals are given', () => {
    expect(normalize(formatNumber(1234, 'compact', 'es'))).toBe('1,2 mil');
    expect(normalize(formatNumber(1234, 'standard', 'es'))).toBe('1.234');
  });

  it('leaves the original format untouched', () => {
    expect(formatNumber(1234.56, 'original', 'es', 0)).toBe(1234.56);
  });
});

describe('parseTitle', () => {
  const datachart = [
    { Periodo: '2024', Isla: 'Tenerife' },
    { Periodo: '2025', Isla: 'Gran Canaria' },
  ];

  it('replaces each variable with the value of the last row', () => {
    expect(parseTitle(`\${Isla} en \${ Periodo }`, datachart)).toBe(
      'Gran Canaria en 2025'
    );
  });

  it('keeps the variable when the column does not exist', () => {
    expect(parseTitle(`Datos de \${Año}`, datachart)).toBe(`Datos de \${Año}`);
    expect(parseTitle(`Datos de \${Periodo}`, [])).toBe(`Datos de \${Periodo}`);
  });

  it('returns an empty title as it is', () => {
    expect(parseTitle('', datachart)).toBe('');
    expect(parseTitle(undefined, datachart)).toBeUndefined();
  });

  // The parser reads the dates in local time, as these are built
  it.each([
    ['YYYY', new Date(2025, 0, 1), '2025'],
    ['YYYY-MM', new Date(2025, 0, 1), '2025-01'],
    ['YY-MM', new Date(2025, 0, 1), '25-01'],
    ['DD/MM/YYYY', new Date(2025, 0, 31), '31/01/2025'],
    ['DD Month YYYY', new Date(2025, 0, 31), '31 enero 2025'],
    ['YYYY-MM-DD HH:mm:ss', new Date(2025, 0, 31, 9, 5), '2025-01-31 09:05:00'],
    ['YYYY-MM-DDTHH:mm:ss', new Date(2025, 0, 31, 9, 5), '2025-01-31T09:05:00'],
    ['YYYY-MMM', new Date(2025, 0, 1), '2025-M01'],
    ['YYYY-[Q]Q', new Date(2025, 3, 1), '2025-Q2'],
    ['YYYY-[W]WW', new Date(2025, 11, 29), '2026-W01'],
  ])('writes a date of a %s column as the column', (dateFormat, date, text) => {
    const dataTypes = { Periodo: { type: 'date', dateFormat } };
    expect(
      parseTitle(`Datos de \${Periodo}`, [{ Periodo: date }], dataTypes, 'es')
    ).toBe(`Datos de ${text}`);
  });

  it('writes a date as YYYY-MM-DD when its column has no format', () => {
    expect(
      parseTitle(`Datos de \${Periodo}`, [{ Periodo: new Date(2025, 0, 1) }])
    ).toBe('Datos de 2025-01-01');
  });
});

describe('titleColumns', () => {
  it('lists the columns of the variables once and without spaces', () => {
    expect(
      titleColumns(`\${Isla} en \${ Periodo } (\${Isla}, \${Tipo de dato})`)
    ).toEqual(['Isla', 'Periodo', 'Tipo de dato']);
  });

  it('is empty without variables or without title', () => {
    expect(titleColumns('Población de Canarias')).toEqual([]);
    expect(titleColumns('')).toEqual([]);
    expect(titleColumns(undefined)).toEqual([]);
  });
});
