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

const DEFAULT_BASE_LAYER = 'EDATOS';

const isStyleVisible = (layer, style) =>
  !layer.hiddenStyles?.includes(style.styleName);

function OverlayToggleListener({ onToggle }) {
  useMapEvents({
    overlayadd: (e) => onToggle(e.name, true),
    overlayremove: (e) => onToggle(e.name, false),
  });
  return null;
}

export default function EgraphMapContainer(props) {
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

  const isBaseLayerChecked = (name) =>
    (props.baseLayer ?? DEFAULT_BASE_LAYER) === name;

  const { sources, setSources } = props;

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
      let changed = false;
      sources.forEach((source) =>
        source.selectedLayers.forEach((layer) =>
          selectedStyles(layer)
            .filter(
              (style) =>
                layerName(layer, style) === name &&
                isStyleVisible(layer, style) !== visible
            )
            .forEach((style) => {
              const hiddenStyles = layer.hiddenStyles ?? [];
              layer.hiddenStyles = visible
                ? hiddenStyles.filter((s) => s !== style.styleName)
                : [...hiddenStyles, style.styleName];
              changed = true;
            })
        )
      );
      if (changed) {
        setSources?.(
          sources.map((source) => ({
            ...source,
            selectedLayers: [...source.selectedLayers],
          }))
        );
      }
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
        <OverlayToggleListener onToggle={handleOverlayToggle} />
        <LayersControl position="topright">
          {mapboxUrl && (
            <LayersControl.BaseLayer
              name="EDATOS"
              checked={isBaseLayerChecked('EDATOS')}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://www.mapbox.com/feedback/">Mapbox</a>'
                url={mapboxUrl}
              />
            </LayersControl.BaseLayer>
          )}
          <LayersControl.BaseLayer
            name="Positron (Light)"
            checked={isBaseLayerChecked('Positron (Light)')}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer
            name="Dark Matter"
            checked={isBaseLayerChecked('Dark Matter')}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />
          </LayersControl.BaseLayer>
          {props.sources.map((source) =>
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
        {props.sources.map((source) =>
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
