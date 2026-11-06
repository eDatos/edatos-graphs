import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { Control } from 'leaflet';
import EgraphMapContainer from './EgraphMapContainer';

// Unlike EgraphMapContainer.test.js, these tests use the real Leaflet layers
// control, to check how it interacts with the recreation of the WMS layers
jest.mock('./Legend', () => () => null);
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

function wmsLayer(name, props = {}) {
  return {
    Name: name,
    Title: name,
    StyleSelected: [
      { styleName: `${name}-style`, styleTitle: `${name} style` },
    ],
    ...props,
  };
}

function mapWith(layers, setSources, mapRef) {
  return (
    <EgraphMapContainer
      sources={[
        { url: 'https://wms.test/wms', layers, selectedLayers: layers },
      ]}
      setSources={setSources}
      setMap={mapRef}
    />
  );
}

// Checkbox of each overlay in the layers control, by the name of the overlay
function overlayCheckboxes(container) {
  return Object.fromEntries(
    Array.from(
      container.querySelectorAll('.leaflet-control-layers-overlays label'),
      (label) => [label.textContent.trim(), label.querySelector('input')]
    )
  );
}

describe('WMSCustomLayer', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  // Reordering the overlays changes stackOrder, so all of them are recreated
  it('keeps the visibility of the overlays when they are recreated', async () => {
    const first = wmsLayer('first');
    const second = wmsLayer('second', { hiddenStyles: ['second-style'] });
    const setSources = jest.fn();
    const mapRef = React.createRef();
    const { container, findByText, rerender } = render(
      mapWith([first, second], setSources, mapRef)
    );
    await findByText('second style');
    const addOverlay = jest.spyOn(Control.Layers.prototype, 'addOverlay');
    // Listen on the map directly: the listener of EgraphMapContainer is
    // registered again on each render, so it would miss the events fired while
    // the layers are removed
    const overlayEvents = jest.fn();
    mapRef.current.on('overlayadd overlayremove', overlayEvents);

    rerender(mapWith([second, first], setSources, mapRef));

    expect(addOverlay).toHaveBeenCalledTimes(2);
    expect(overlayEvents).not.toHaveBeenCalled();
    expect(setSources).not.toHaveBeenCalled();
    const checkboxes = overlayCheckboxes(container);
    expect(checkboxes['first style'].checked).toBe(true);
    expect(checkboxes['second style'].checked).toBe(false);
  });

  it('reports the overlays toggled after they are recreated', async () => {
    const first = wmsLayer('first');
    const second = wmsLayer('second');
    const setSources = jest.fn();
    const { container, findByText, rerender } = render(
      mapWith([first, second], setSources)
    );
    await findByText('second style');
    rerender(mapWith([second, first], setSources));

    fireEvent.click(overlayCheckboxes(container)['first style']);

    expect(setSources).toHaveBeenCalledTimes(1);
    const [newSource] = setSources.mock.calls[0][0];
    expect(newSource.selectedLayers.map((layer) => layer.hiddenStyles)).toEqual(
      [undefined, ['first-style']]
    );
  });
});
