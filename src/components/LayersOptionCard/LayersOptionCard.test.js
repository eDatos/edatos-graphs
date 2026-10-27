import React from 'react';
import { fireEvent, render, within } from '@testing-library/react';
import LayersOptionCard from './LayersOptionCard';

function layerWithStyle(name) {
  const style = {
    styleName: `${name}-style`,
    styleTitle: `${name} style`,
    LegendURL: { url: `${name}.png` },
  };
  return {
    Name: name,
    Title: name,
    [style.styleName]: style,
    StyleSelected: [style],
  };
}

function renderCard(selectedLayers, index = 0) {
  return render(
    <LayersOptionCard
      title="WMS"
      layers={selectedLayers}
      selectedLayers={selectedLayers}
      setSelectedLayers={() => {}}
      index={index}
      onRemove={() => {}}
    />
  );
}

describe('LayersOptionCard', () => {
  // The bootstrap custom checkboxes hide the input, so the user clicks the label
  it('toggles the legend of the layer whose label is clicked', () => {
    const layers = [layerWithStyle('first'), layerWithStyle('second')];
    const { getAllByText } = renderCard(layers);

    const legendLabels = getAllByText(
      'global.section.wmslayerselection.style.legend'
    );
    fireEvent.click(legendLabels[1]);

    expect(layers[0].showLegend).toBeFalsy();
    expect(layers[1].showLegend).toBe(true);
  });

  it('toggles the legend of the right WMS service when there are several', () => {
    const firstServiceLayers = [layerWithStyle('first')];
    const secondServiceLayers = [layerWithStyle('second')];
    renderCard(firstServiceLayers, 0);
    const { container } = renderCard(secondServiceLayers, 1);

    fireEvent.click(
      within(container).getByText(
        'global.section.wmslayerselection.style.legend'
      )
    );

    expect(firstServiceLayers[0].showLegend).toBeFalsy();
    expect(secondServiceLayers[0].showLegend).toBe(true);
  });

  it('forgets the visibility of the styles that are no longer selected', () => {
    const layer = layerWithStyle('first');
    const otherStyle = {
      styleName: 'other-style',
      styleTitle: 'other style',
      LegendURL: { url: 'other.png' },
    };
    layer[otherStyle.styleName] = otherStyle;
    layer.StyleSelected = [...layer.StyleSelected, otherStyle];
    layer.hiddenStyles = ['first-style', 'other-style'];
    const { getByText } = renderCard([layer]);

    const token = getByText('other style').closest('.rbt-token');
    fireEvent.click(within(token).getByLabelText('Remove'));

    expect(layer.hiddenStyles).toEqual(['first-style']);
  });

  it('enables the checkboxes of a layer that already has styles selected', () => {
    const layers = [layerWithStyle('first')];
    const { getByLabelText } = renderCard(layers);

    expect(
      getByLabelText('global.section.wmslayerselection.style.legend')
    ).toBeEnabled();
  });
});
