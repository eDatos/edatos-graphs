import React from 'react';
import { render } from '@testing-library/react';
import EDatosGraph from './index';

// ECharts does not run on jsdom: the chart is rendered as its title, with the
// renderer it is given
jest.mock('echarts-for-react', () => {
  const { createElement } = require('react');
  return ({ option, opts }) =>
    createElement(
      'div',
      { 'data-testid': 'chart', 'data-renderer': opts?.renderer },
      option?.title?.text
    );
});
jest.mock('echarts', () => ({ registerLocale: () => {} }));
// d3 7 is published only as ESM, which Jest does not transform here: the CSV
// parser of the widget gets dsvFormat from d3-dsv 1, which has the same API
jest.mock('d3', () => ({ dsvFormat: jest.requireActual('d3-dsv').dsvFormat }));
// The real charts need the whole d3, so they are replaced by one that shows the
// title it is given: the widget resolves the variables before calling it
jest.mock('../../../charts', () => ({
  __esModule: true,
  default: [
    {
      getChartOptions: (visualOptions) => ({
        title: { text: visualOptions.title },
      }),
    },
  ],
}));

const props = {
  chartIndex: 0,
  visualOptions: { title: `Datos de \${Periodo}`, render: 'svg' },
  mapping: {},
  dataTypes: { Periodo: 'string', Valor: 'number' },
  locale: 'es',
  decimalsSeparator: ',',
  thousandsSeparator: '.',
};

afterEach(() => {
  delete global.fetch;
});

describe('EDatosGraph title', () => {
  it('resolves the variables with the last row of the embedded data', async () => {
    const { findByText } = render(
      <EDatosGraph
        {...props}
        source={{ type: 'paste' }}
        data={[
          { Periodo: '2024', Valor: '1' },
          { Periodo: '2025', Valor: '2' },
        ]}
      />
    );
    expect(await findByText('Datos de 2025')).toBeInTheDocument();
  });

  it('resolves the variables with the last row of the data it loads', async () => {
    global.fetch = jest.fn(() =>
      Promise.resolve({
        text: () => Promise.resolve('Periodo,Valor\n2024,1\n2026,3'),
      })
    );
    const { findByText } = render(
      <EDatosGraph
        {...props}
        source={{ type: 'url', url: 'https://example.org/datos.csv' }}
        data={[]}
      />
    );
    expect(await findByText('Datos de 2026')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      'https://example.org/datos.csv',
      expect.anything()
    );
  });

  it('writes a date as it is written in its column', async () => {
    const { findByText } = render(
      <EDatosGraph
        {...props}
        dataTypes={{
          Periodo: { type: 'date', dateFormat: 'YYYY-MM' },
          Valor: 'number',
        }}
        source={{ type: 'paste' }}
        data={[
          { Periodo: '2024-12', Valor: '1' },
          { Periodo: '2025-01', Valor: '2' },
        ]}
      />
    );
    expect(await findByText('Datos de 2025-01')).toBeInTheDocument();
  });
});

describe('EDatosGraph renderer', () => {
  it.each(['svg', 'canvas'])(
    'draws with the %s renderer chosen in the editor',
    async (renderer) => {
      const { findByText } = render(
        <EDatosGraph
          {...props}
          visualOptions={{ ...props.visualOptions, render: renderer }}
          source={{ type: 'paste' }}
          data={[{ Periodo: '2025', Valor: '1' }]}
        />
      );
      const chart = await findByText('Datos de 2025');
      expect(chart).toHaveAttribute('data-renderer', renderer);
    }
  );
});
