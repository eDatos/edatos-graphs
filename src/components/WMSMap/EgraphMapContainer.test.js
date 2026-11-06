import React from 'react';
import { render } from '@testing-library/react';
import EgraphMapContainer from './EgraphMapContainer';

// Handlers registered for the map events, to simulate the layers control
const mockMapEvents = {};

// Leaflet does not run on jsdom: each layer of the layers control is rendered
// as an element with its name and whether it is checked
jest.mock('react-leaflet', () => {
  const { createElement, Fragment } = require('react');
  const controlledLayer =
    (testId) =>
    ({ name, checked, children }) =>
      createElement(
        'div',
        {
          'data-testid': testId,
          'data-name': name,
          'data-checked': String(Boolean(checked)),
        },
        children
      );
  const LayersControl = ({ children }) =>
    createElement(Fragment, null, children);
  LayersControl.BaseLayer = controlledLayer('base-layer');
  LayersControl.Overlay = controlledLayer('overlay');
  return {
    MapContainer: ({ children }) => createElement('div', null, children),
    LayersControl,
    TileLayer: () => null,
    useMapEvents: (handlers) => {
      mockMapEvents.handlers = handlers;
    },
  };
});
jest.mock('./WMSCustomLayer', () => () => null);
jest.mock(
  './Legend',
  () =>
    ({ layerTitle }) =>
      require('react').createElement(
        'span',
        { 'data-testid': 'legend' },
        layerTitle
      )
);
jest.mock('../ApplicationConfig/ApplicationConfig', () => ({
  applicationConfig: () =>
    Promise.resolve({
      maps: {
        mapbox_url: 'https://mapbox.test/{z}/{x}/{y}.png',
        center: [28.3, -15.6],
        zoom: 7,
      },
    }),
}));

function wmsLayer(styleNames, props = {}) {
  return {
    Name: 'layer',
    Title: 'Layer',
    StyleSelected: styleNames.map((styleName) => ({
      styleName,
      styleTitle: `${styleName} style`,
      LegendURL: { url: `${styleName}.png` },
    })),
    showLegend: true,
    ...props,
  };
}

// In the editor the selected layers are the same objects as the layer options
function wmsSource(layer) {
  return { url: 'https://wms.test', layers: [layer], selectedLayers: [layer] };
}

async function renderMap(props) {
  const result = render(<EgraphMapContainer sources={[]} {...props} />);
  await result.findAllByTestId('base-layer');
  return result;
}

const checkedByName = (layers) =>
  Object.fromEntries(
    layers.map((layer) => [
      layer.dataset.name,
      layer.dataset.checked === 'true',
    ])
  );

describe('EgraphMapContainer', () => {
  it('checks the EDATOS base layer by default', async () => {
    const { getAllByTestId } = await renderMap();

    expect(checkedByName(getAllByTestId('base-layer'))).toEqual({
      EDATOS: true,
      'Positron (Light)': false,
      'Dark Matter': false,
    });
  });

  it('checks the base layer given', async () => {
    const { getAllByTestId } = await renderMap({ baseLayer: 'Dark Matter' });

    expect(checkedByName(getAllByTestId('base-layer'))).toEqual({
      EDATOS: false,
      'Positron (Light)': false,
      'Dark Matter': true,
    });
  });

  it('reports the base layer chosen in the layers control', async () => {
    const setBaseLayer = jest.fn();
    await renderMap({ setBaseLayer });

    mockMapEvents.handlers.baselayerchange({ name: 'Dark Matter' });

    expect(setBaseLayer).toHaveBeenCalledWith('Dark Matter');
  });

  it('unchecks the overlays of the hidden styles and hides their legend', async () => {
    const layer = wmsLayer(['a', 'b'], { hiddenStyles: ['b'] });
    const { getAllByTestId } = await renderMap({ sources: [wmsSource(layer)] });

    expect(checkedByName(getAllByTestId('overlay'))).toEqual({
      'a style': true,
      'b style': false,
    });
    expect(
      getAllByTestId('legend').map((legend) => legend.textContent)
    ).toEqual(['a style']);
  });

  it('hides the style unchecked in the layers control without mutating the sources', async () => {
    const layer = wmsLayer(['a', 'b']);
    const sources = [wmsSource(layer)];
    const setSources = jest.fn();
    await renderMap({ sources, setSources });

    mockMapEvents.handlers.overlayremove({ name: 'b style' });

    expect(setSources).toHaveBeenCalledTimes(1);
    const [newSource] = setSources.mock.calls[0][0];
    expect(newSource.selectedLayers[0].hiddenStyles).toEqual(['b']);
    // The layer selector compares the selected layers with the options
    expect(newSource.layers[0]).toBe(newSource.selectedLayers[0]);
    expect(layer.hiddenStyles).toBeUndefined();
    expect(sources[0].selectedLayers[0]).toBe(layer);
  });

  it('shows the style checked in the layers control', async () => {
    const layer = wmsLayer(['a', 'b'], { hiddenStyles: ['a', 'b'] });
    const setSources = jest.fn();
    await renderMap({ sources: [wmsSource(layer)], setSources });

    mockMapEvents.handlers.overlayadd({ name: 'a style' });

    const [newSource] = setSources.mock.calls[0][0];
    expect(newSource.selectedLayers[0].hiddenStyles).toEqual(['b']);
  });

  it('ignores the overlay events that do not change the visibility', async () => {
    const layer = wmsLayer(['a', 'b'], { hiddenStyles: ['b'] });
    const setSources = jest.fn();
    await renderMap({ sources: [wmsSource(layer)], setSources });

    mockMapEvents.handlers.overlayadd({ name: 'a style' });
    mockMapEvents.handlers.overlayremove({ name: 'b style' });
    mockMapEvents.handlers.overlayremove({ name: 'unknown style' });

    expect(setSources).not.toHaveBeenCalled();
  });
});
