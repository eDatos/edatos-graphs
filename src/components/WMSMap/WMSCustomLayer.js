import { useEffect, useRef } from 'react';
import { useLeafletContext } from '@react-leaflet/core';
import * as WMS from 'leaflet.wms';

const MySource = WMS.Source.extend({
  showFeatureInfo: function (latlng, info) {
    var emptyBody = info?.match(/<body>\s*<\/body>/);
    if (!this._map || !info || (emptyBody && emptyBody.length > 0)) {
      return;
    }
    if (this._map._popup?.isOpen()) {
      const content = this._map._popup.getContent();
      this._map._popup.setContent(`${info}<br><br>${content}`);
    } else {
      this._map.openPopup(info, latlng, {
        maxWidth: '1600',
        keepInView: true,
        autoPan: true,
      });
    }
  },
  onRemove: function () {},
});

const WMSCustomLayer = ({ layer, url, style, identify, stackOrder }) => {
  const context = useLeafletContext();
  const layerRef = useRef();
  const layerName = layer['Name'];

  // Only recreate the layer when its definition changes. Recreating it on every
  // render re-adds it to the map, re-enabling overlays the user has unchecked.
  // stackOrder changes when overlays are added, removed or reordered: all of
  // them are then recreated, so they are re-added (and stacked) in the new order
  useEffect(() => {
    const container = context.layerContainer || context.map;

    const source = new MySource(url, {
      format: 'image/png',
      transparent: 'true',
      styles: style,
      info_format: 'text/html',
      identify,
    });

    layerRef.current = source.getLayer(layerName);
    container.addLayer(layerRef.current);
    return () => {
      source.removeSubLayer(layerName);
      container.removeLayer(layerRef.current);
    };
  }, [context, url, layerName, style, identify, stackOrder]);

  return null;
};

export default WMSCustomLayer;
