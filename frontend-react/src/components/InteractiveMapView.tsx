import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface ClientLocation {
  id: number;
  cleanName: string;
  email?: string;
  city: string;
  province?: string;
  address?: string;
  ipAddress: string;
  operatingLocation: string;
  latitude: number;
  longitude: number;
  projColor: string;
  projName: string;
  [key: string]: any;
}

interface InteractiveMapViewProps {
  clients: ClientLocation[];
  selectedClient: ClientLocation | null;
  onSelectClient: (client: ClientLocation | null) => void;
  mode: 'rd' | 'world';
  showUserPins?: boolean;
}

export default function InteractiveMapView({
  clients,
  selectedClient,
  onSelectClient,
  mode,
  showUserPins = true
}: InteractiveMapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  // 1. Inicializar el mapa de Leaflet
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Coordenadas centrales de República Dominicana: 18.7357° N, 70.1627° W
      const initialCenter: L.LatLngExpression = mode === 'rd' ? [18.7357, -70.1627] : [22.0, -25.0];
      const initialZoom = mode === 'rd' ? 8 : 2;

      const map = L.map(mapContainerRef.current, {
        center: initialCenter,
        zoom: initialZoom,
        zoomControl: true,
        scrollWheelZoom: true,
        attributionControl: false
      });

      // Tile layer de OpenStreetMap estándar (idéntico a la imagen compartida en la captura 3)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        subdomains: ['a', 'b', 'c']
      }).addTo(map);

      // Capa para marcadores
      const markersLayer = L.layerGroup().addTo(map);
      markersLayerRef.current = markersLayer;
      mapInstanceRef.current = map;

      setTimeout(() => {
        map.invalidateSize();
      }, 250);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markersLayerRef.current = null;
      }
    };
  }, []);

  // 2. Transición suave según el modo: RD vs Mundial
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    map.invalidateSize();

    if (mode === 'rd') {
      // Enfocar República Dominicana con zoom nítido de provincias y carreteras
      map.flyTo([18.7357, -70.1627], 8, {
        animate: true,
        duration: 1.0
      });
    } else {
      // Enfocar vista global mundial
      map.flyTo([22.0, -25.0], 2, {
        animate: true,
        duration: 1.0
      });
    }
  }, [mode]);

  // 3. Renderizar pines reales interactivos de clientes sobre el mapa
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (!showUserPins) return;

    clients.forEach((client) => {
      const isSelected = selectedClient?.id === client.id;
      const lat = client.latitude;
      const lng = client.longitude;

      if (!lat || !lng || isNaN(lat) || isNaN(lng)) return;

      // Marcador HTML personalizado con pulsación de radar
      const markerHtml = `
        <div class="user-map-pin ${isSelected ? 'active' : ''}" style="position: relative; width: 28px; height: 28px;">
          <div class="user-pin-beacon" style="background: ${client.projColor};"></div>
          <div class="user-pin-core" style="background: ${client.projColor}; border-color: ${isSelected ? '#38BDF8' : '#FFFFFF'}; ${isSelected ? 'transform: scale(1.25);' : ''}">
            ${client.cleanName.charAt(0)}
          </div>
        </div>
      `;

      const icon = L.divIcon({
        className: 'leaflet-custom-client-icon',
        html: markerHtml,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      const marker = L.marker([lat, lng], { icon });

      // Tooltip informativo flotante
      const tooltipContent = `
        <div style="font-family: inherit; font-size: 11.5px; line-height: 1.35; padding: 2px 4px;">
          <strong style="color: #0F172A; font-size: 12px; display: block;">${client.cleanName}</strong>
          <span style="color: #64748B; font-size: 11px;">📍 ${client.city} • ${client.operatingLocation}</span><br/>
          <span style="color: #059669; font-family: monospace; font-size: 10.5px; font-weight: 700;">IP: ${client.ipAddress}</span>
        </div>
      `;

      marker.bindTooltip(tooltipContent, {
        direction: 'top',
        offset: [0, -12],
        opacity: 0.95
      });

      marker.on('click', () => {
        onSelectClient(client);
        map.panTo([lat, lng], { animate: true });
      });

      marker.addTo(layer);
    });
  }, [clients, selectedClient, showUserPins, onSelectClient]);

  // 4. Centrar al seleccionar un cliente específico desde la lista
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedClient) return;

    if (selectedClient.latitude && selectedClient.longitude) {
      map.panTo([selectedClient.latitude, selectedClient.longitude], { animate: true });
    }
  }, [selectedClient]);

  return (
    <div
      ref={mapContainerRef}
      style={{
        width: '100%',
        height: '440px',
        borderRadius: '12px',
        overflow: 'hidden',
        position: 'relative',
        zIndex: 1
      }}
    />
  );
}
