import React, { useCallback, useEffect, useState } from 'react';
import {
  LayersControl,
  MapContainer,
  TileLayer,
  useMapEvents,
} from 'react-leaflet';
import WMSCustomLayer from './WMSCustomLayer';
import 'leaflet/dist/leaflet.css';
import Legend from './Legend';
import { applicationConfig } from '../ApplicationConfig/ApplicationConfig';
import styles from './WMSMap.module.scss';

// The first one is the default base layer. The url of the EDATOS one comes from
// the application configuration
const BASE_LAYERS = [
  {
    name: 'EDATOS',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://www.mapbox.com/feedback/">Mapbox</a>',
  },
  {
    name: 'Positron (Light)',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
  {
    name: 'Dark Matter',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
];

const DEFAULT_BASE_LAYER = BASE_LAYERS[0].name;

const isStyleVisible = (layer, style) =>
  !layer.hiddenStyles?.includes(style.styleName);

function LayersControlListener({ onOverlayToggle, onBaseLayerChange }) {
  useMapEvents({
    overlayadd: (e) => onOverlayToggle(e.name, true),
    overlayremove: (e) => onOverlayToggle(e.name, false),
    baselayerchange: (e) => onBaseLayerChange?.(e.name),
  });
  return null;
}

export default function EgraphMapContainer(props) {
  const { sources, setSources, baseLayer, setBaseLayer } = props;
  const styleMap = { width: '100%', height: '80vh' };  
  const [mapboxUrl, setMapBoxUrl] = useState(null);
  const [center, setCenter] = useState(props.center);
  const [zoom, setZoom] = useState(props.zoom);
  const [applicationConfigLoad, setApplicationConfigLoad] = useState(false);

  useEffect(() => {
    applicationConfig(props.baseUrl).then((applicationConfigJson) => {
      setMapBoxUrl(applicationConfigJson['maps']['mapbox_url']);
      setCenter(
        (current) => current || applicationConfigJson['maps']['center']
      );
      setZoom((current) => current || applicationConfigJson['maps']['zoom']);
      setApplicationConfigLoad(true);
    });
  }, [props.baseUrl]);

  const selectedStyles = useCallback((layer) => {
    return layer.StyleSelected ?? [{ styleName: '' }];
  }, []);

  const layerName = useCallback((layer, style) => {
    if (layer.hideStyleName) {
      return layer.Title;
    }
    var name = style.styleName !== '' ? style.styleTitle : layer.Title;
    if (layer.showLayerName && name !== '') {
      return `${layer.Title} - ${name}`;
    }
    return name;
  }, []);

  const stackOrder = sources
    .flatMap((source) =>
      source.selectedLayers.flatMap((layer) =>
        selectedStyles(layer).map((style) => layerName(layer, style))
      )
    )
    .join('\n');

  // Keep the visibility chosen in the layers control in the layer definition
  // (hiddenStyles), so it is exported to the widget as the default visibility
  const handleOverlayToggle = useCallback(
    (name, visible) => {
      const toggledLayers = new Map();
      sources.forEach((source) =>
        source.selectedLayers.forEach((layer) => {
          const toggledStyles = selectedStyles(layer)
            .filter(
              (style) =>
                layerName(layer, style) === name &&
                isStyleVisible(layer, style) !== visible
            )
            .map((style) => style.styleName);
          if (toggledStyles.length > 0) {
            const hiddenStyles = layer.hiddenStyles ?? [];
            toggledLayers.set(layer, {
              ...layer,
              hiddenStyles: visible
                ? hiddenStyles.filter((s) => !toggledStyles.includes(s))
                : [...hiddenStyles, ...toggledStyles],
            });
          }
        })
      );
      if (toggledLayers.size === 0) {
        return;
      }
      // In the editor the layer options of the source (layers) are the same
      // objects as the selected ones. Replace them too: the layer selector
      // compares both lists, and would offer the toggled layer again
      const replaceToggled = (layers) =>
        layers?.map((layer) => toggledLayers.get(layer) ?? layer);
      setSources?.(
        sources.map((source) => ({
          ...source,
          layers: replaceToggled(source.layers),
          selectedLayers: replaceToggled(source.selectedLayers),
        }))
      );
    },
    [sources, setSources, selectedStyles, layerName]
  );

  return (
    applicationConfigLoad && (
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        style={styleMap}
        className={styles['map-border']}
        ref={props.setMap}
      >
        <LayersControlListener
          onOverlayToggle={handleOverlayToggle}
          onBaseLayerChange={setBaseLayer}
        />
        <LayersControl position="topright">
          {BASE_LAYERS.map(
            ({ name, url = mapboxUrl, attribution }) =>
              url && (
                <LayersControl.BaseLayer
                  key={name}
                  name={name}
                  checked={name === (baseLayer ?? DEFAULT_BASE_LAYER)}
                >
                  <TileLayer attribution={attribution} url={url} />
                </LayersControl.BaseLayer>
              )
          )}
          {sources.map((source) =>
            source.selectedLayers.map((layer) => {
              return selectedStyles(layer).map((style, index) => (
                <LayersControl.Overlay
                  name={layerName(layer, style)}
                  checked={isStyleVisible(layer, style)}
                  key={layerName(layer, style)}
                >
                  <WMSCustomLayer
                    key={layerName(layer, style)}
                    layer={layer}
                    url={source.url}
                    style={style.styleName}
                    identify={index === 0}
                    stackOrder={stackOrder}
                  />
                </LayersControl.Overlay>
              ));
            })
          )}
        </LayersControl>
        {sources.map((source) =>
          source.selectedLayers.map((layer) => {
            return selectedStyles(layer).map((style) => (
              <React.Fragment key={layerName(layer, style)}>
                {layer.showLegend && isStyleVisible(layer, style) && (
                  <Legend
                    legendURL={style.LegendURL}
                    layer={layerName(layer, style)}
                    layerTitle={layerName(layer, style)}
                  />
                )}
              </React.Fragment>
            ));
          })
        )}
      </MapContainer>
    )
  );
}
