import React, { useState } from 'react';
import EgraphMapContainer from '../../../components/WMSMap/EgraphMapContainer';

const EDatosWMS = (props) => {
  // Local copy of the sources so the legends follow the layers toggled by the
  // visitor. Changes are not persisted
  const [sources, setSources] = useState(props.sources);
  return (
    <EgraphMapContainer
      center={props.center}
      zoom={props.zoom}
      sources={sources}
      setSources={setSources}
      baseLayer={props.baseLayer}
      baseUrl={props.baseUrl}
    />
  );
};

export default EDatosWMS;
