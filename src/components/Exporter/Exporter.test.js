import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import i18next from 'i18next';
import Exporter from './Exporter';

// The title uses Periodo, which is not mapped, and Otra is neither mapped nor
// used by the title
const userData = [
  { Periodo: '2024', Isla: 'Tenerife', Valor: '1', Otra: 'a' },
  { Periodo: '2025', Isla: 'Tenerife', Valor: '2', Otra: 'b' },
];
const dataTypes = {
  Periodo: 'string',
  Isla: 'string',
  Valor: 'number',
  Otra: 'string',
};
const mapping = {
  x: { value: ['Isla'] },
  size: { value: ['Valor'] },
};
const title = `Datos de \${Periodo}`;

beforeAll(() => {
  // cimode: t() returns the key
  i18next.init({ lng: 'cimode', initImmediate: false });
});

// Renders the Exporter, chooses the widget format and returns the configuration
// that the fragment passes to EdatosGraphs.widgets.egraph.render
function exportWidget(dataSource, chartTitle = title) {
  const { getByText, container } = render(
    <Exporter
      userData={userData}
      // Until EDATOS-6021 App passed the parsed dataset to resolve the title at
      // export time; the Exporter must ignore it
      dataset={userData}
      dataSource={dataSource}
      chartIndex={0}
      mapping={mapping}
      visualOptions={{ title: chartTitle, render: 'canvas' }}
      dataTypes={dataTypes}
      dimensions={[]}
      locale="es"
    />
  );
  fireEvent.click(getByText('GLOBAL.SECTION.EXPORT.FORMATS.TITLE'));
  fireEvent.click(getByText('GLOBAL.SECTION.EXPORT.FORMATS.WIDGET'));
  const fragment = container.querySelector('textarea').value;
  return JSON.parse(fragment.match(/\.render\(([\s\S]*)\);/)[1]);
}

describe('Exporter widget', () => {
  it('keeps the variables of the title for the widget to resolve them', () => {
    const config = exportWidget({ type: 'paste' });
    expect(config.visualOptions.title).toBe(title);
  });

  it('exports the columns of the title even if they are not mapped', () => {
    const config = exportWidget({ type: 'paste' });
    expect(Object.keys(config.dataTypes).sort()).toEqual([
      'Isla',
      'Periodo',
      'Valor',
    ]);
    expect(config.data).toEqual([
      { Periodo: '2024', Isla: 'Tenerife', Valor: '1' },
      { Periodo: '2025', Isla: 'Tenerife', Valor: '2' },
    ]);
  });

  it('ignores the variables of the title that are not columns', () => {
    const config = exportWidget({ type: 'paste' }, `Datos de \${Año}`);
    expect(Object.keys(config.dataTypes).sort()).toEqual(['Isla', 'Valor']);
    expect(config.data).toEqual([
      { Isla: 'Tenerife', Valor: '1' },
      { Isla: 'Tenerife', Valor: '2' },
    ]);
  });

  it('leaves the data to the source when the widget loads it dynamically', () => {
    const config = exportWidget({
      type: 'url',
      url: 'https://example.org/datos.csv',
    });
    expect(config.data).toEqual([]);
    expect(config.dataTypes).toHaveProperty('Periodo', 'string');
    expect(config.visualOptions.title).toBe(title);
  });
});
