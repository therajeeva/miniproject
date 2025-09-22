// components/3d/Globe3D.tsx - 3D Interactive Globe Component
'use client';

import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { 
  Sphere, 
  Html, 
  OrbitControls, 
  Stars, 
  useTexture,
  Text,
  Billboard
} from '@react-three/drei';
import * as THREE from 'three';
import { motion } from 'framer-motion';
import { Alert, LocationLog, SafetyScore } from '@/types/api';

interface Globe3DProps {
  alerts: Alert[];
  locations: LocationLog[];
  safetyScores: SafetyScore[];
  onLocationClick?: (location: LocationLog) => void;
  onAlertClick?: (alert: Alert) => void;
}

// Convert lat/lng to 3D position on sphere
const latLngToVector3 = (lat: number, lng: number, radius: number = 2): THREE.Vector3 => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);

  return new THREE.Vector3(x, y, z);
};

// Alert markers on the globe
function AlertMarker({ alert, onClick }: { alert: Alert; onClick?: (alert: Alert) => void }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const position = latLngToVector3(alert.location.latitude, alert.location.longitude);
  
  const color = useMemo(() => {
    switch (alert.severity) {
      case 'critical': return '#ff0000';
      case 'high': return '#ff6600';
      case 'medium': return '#ffaa00';
      case 'low': return '#ffff00';
      default: return '#ffffff';
    }
  }, [alert.severity]);

  useFrame((state) => {
    if (meshRef.current) {
      // Pulse animation for active alerts
      if (alert.status === 'active') {
        meshRef.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 3) * 0.2);
      }
    }
  });

  return (
    <group position={position}>
      <mesh 
        ref={meshRef}
        onClick={() => onClick?.(alert)}
        onPointerOver={(e) => {
          document.body.style.cursor = 'pointer';
          e.stopPropagation();
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshBasicMaterial color={color} />
      </mesh>
      
      {alert.status === 'active' && (
        <Billboard>
          <Text
            fontSize={0.1}
            color={color}
            anchorX="center"
            anchorY="middle"
            position={[0, 0.2, 0]}
          >
            {alert.type.toUpperCase()}
          </Text>
        </Billboard>
      )}
    </group>
  );
}

// Tourist location markers
function LocationMarker({ location, onClick }: { location: LocationLog; onClick?: (location: LocationLog) => void }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const position = latLngToVector3(location.latitude, location.longitude);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.01;
    }
  });

  return (
    <group position={position}>
      <mesh 
        ref={meshRef}
        onClick={() => onClick?.(location)}
        onPointerOver={(e) => {
          document.body.style.cursor = 'pointer';
          e.stopPropagation();
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <coneGeometry args={[0.02, 0.08, 6]} />
        <meshBasicMaterial color="#00ff88" />
      </mesh>
    </group>
  );
}

// Main globe component
function Globe({ alerts, locations, safetyScores, onLocationClick, onAlertClick }: Globe3DProps) {
  const globeRef = useRef<THREE.Mesh>(null);
  
  // Load earth texture (you can add a real earth texture here)
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    
    // Create a simple gradient earth texture
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#1e3a8a');
    gradient.addColorStop(0.5, '#065f46');
    gradient.addColorStop(1, '#1e3a8a');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 256);
    
    return new THREE.CanvasTexture(canvas);
  }, []);

  useFrame(() => {
    if (globeRef.current) {
      globeRef.current.rotation.y += 0.002;
    }
  });

  return (
    <>
      {/* Globe */}
      <mesh ref={globeRef}>
        <sphereGeometry args={[2, 64, 64]} />
        <meshPhongMaterial map={texture} transparent opacity={0.8} />
      </mesh>

      {/* Alert markers */}
      {alerts.map((alert) => (
        <AlertMarker 
          key={alert._id} 
          alert={alert} 
          onClick={onAlertClick}
        />
      ))}

      {/* Location markers */}
      {locations.map((location) => (
        <LocationMarker 
          key={location._id} 
          location={location} 
          onClick={onLocationClick}
        />
      ))}
    </>
  );
}

// Camera controller for smooth transitions
function CameraController() {
  const { camera } = useThree();
  
  useEffect(() => {
    camera.position.set(0, 0, 6);
  }, [camera]);

  return null;
}

// Main component
export default function Globe3D({ 
  alerts, 
  locations, 
  safetyScores, 
  onLocationClick, 
  onAlertClick 
}: Globe3DProps) {
  const [selectedItem, setSelectedItem] = useState<Alert | LocationLog | null>(null);

  const handleLocationClick = (location: LocationLog) => {
    setSelectedItem(location);
    onLocationClick?.(location);
  };

  const handleAlertClick = (alert: Alert) => {
    setSelectedItem(alert);
    onAlertClick?.(alert);
  };

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-gray-900 to-black">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 60 }}
        gl={{ antialias: true, alpha: true }}
      >
        {/* Lighting */}
        <ambientLight intensity={0.4} />
        <pointLight position={[10, 10, 10]} intensity={0.8} />
        <pointLight position={[-10, -10, -10]} intensity={0.3} />

        {/* Stars background */}
        <Stars 
          radius={300} 
          depth={50} 
          count={1000} 
          factor={4} 
          saturation={0} 
        />

        {/* Globe and markers */}
        <Globe 
          alerts={alerts}
          locations={locations}
          safetyScores={safetyScores}
          onLocationClick={handleLocationClick}
          onAlertClick={handleAlertClick}
        />

        {/* Controls */}
        <OrbitControls 
          enableZoom={true}
          enablePan={true}
          enableRotate={true}
          zoomSpeed={0.6}
          panSpeed={0.5}
          rotateSpeed={0.4}
          minDistance={3}
          maxDistance={15}
        />

        <CameraController />
      </Canvas>

      {/* Information overlay */}
      {selectedItem && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          className="absolute top-4 right-4 bg-black/80 backdrop-blur-md rounded-lg p-4 text-white max-w-sm"
        >
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-semibold">
              {'type' in selectedItem ? 'Alert Details' : 'Location Info'}
            </h3>
            <button 
              onClick={() => setSelectedItem(null)}
              className="text-gray-400 hover:text-white"
            >
              ✕
            </button>
          </div>
          
          {'type' in selectedItem ? (
            // Alert details
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-400">Type:</span>
                <span className="capitalize">{selectedItem.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Severity:</span>
                <span className={`capitalize ${
                  selectedItem.severity === 'critical' ? 'text-red-400' :
                  selectedItem.severity === 'high' ? 'text-orange-400' :
                  selectedItem.severity === 'medium' ? 'text-yellow-400' :
                  'text-green-400'
                }`}>
                  {selectedItem.severity}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Status:</span>
                <span className={`capitalize ${
                  selectedItem.status === 'active' ? 'text-red-400' :
                  selectedItem.status === 'resolved' ? 'text-green-400' :
                  'text-yellow-400'
                }`}>
                  {selectedItem.status}
                </span>
              </div>
              {selectedItem.description && (
                <div>
                  <span className="text-gray-400">Description:</span>
                  <p className="text-sm mt-1">{selectedItem.description}</p>
                </div>
              )}
            </div>
          ) : (
            // Location details
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-400">Coordinates:</span>
                <span className="text-sm">
                  {selectedItem.latitude.toFixed(4)}, {selectedItem.longitude.toFixed(4)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Timestamp:</span>
                <span className="text-sm">
                  {new Date(selectedItem.timestamp).toLocaleString()}
                </span>
              </div>
              {selectedItem.accuracy && (
                <div className="flex justify-between">
                  <span className="text-gray-400">Accuracy:</span>
                  <span className="text-sm">{selectedItem.accuracy}m</span>
                </div>
              )}
              {selectedItem.speed && (
                <div className="flex justify-between">
                  <span className="text-gray-400">Speed:</span>
                  <span className="text-sm">{selectedItem.speed} km/h</span>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-black/80 backdrop-blur-md rounded-lg p-4 text-white">
        <h4 className="text-sm font-semibold mb-2">Legend</h4>
        <div className="space-y-2 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <span>Critical Alert</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
            <span>High Alert</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <span>Medium Alert</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-400 rounded-full"></div>
            <span>Tourist Location</span>
          </div>
        </div>
      </div>
    </div>
  );
}