import React, { useRef, useState, useMemo, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, Stars, Line } from '@react-three/drei';
import * as THREE from 'three';
import { motion } from 'framer-motion';
import {
  Sparkles,
  RotateCcw,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Instagram,
  Facebook,
  Star,
} from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { RIVER_WAYPOINTS, EDMONTON_CENTER } from '../utils/sphereData';
import { AgentAvatar } from './AdvisorSection';

/** Convert real Edmonton [lat, lng] onto the front face of a 3D sphere */
function latLngToSphere(lat, lng, radius = 2.02) {
  // Normalize offsets around Downtown Edmonton so West=left, East=right, North=up, South=down
  const nx = Math.max(-0.82, Math.min(0.82, (lng - EDMONTON_CENTER.lng) / 0.22));
  const ny = Math.max(-0.75, Math.min(0.75, (lat - EDMONTON_CENTER.lat) / 0.14));
  const nz = Math.sqrt(Math.max(1 - nx * nx * 0.65 - ny * ny * 0.65, 0.22));
  const v = new THREE.Vector3(nx, ny, nz).normalize().multiplyScalar(radius);
  return [v.x, v.y, v.z];
}

class CanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/** Subtle North Saskatchewan River curve wrapped across the glowing sphere surface */
function RiverOnSphere() {
  const pts = useMemo(() => {
    const raw = RIVER_WAYPOINTS.map(([lat, lng]) => {
      const [x, y, z] = latLngToSphere(lat, lng, 1.54);
      return new THREE.Vector3(x, y, z);
    });
    return new THREE.CatmullRomCurve3(raw).getPoints(72);
  }, []);

  return (
    <>
      <Line points={pts} color="#38BDF8" lineWidth={3.2} transparent opacity={0.85} />
      <Line points={pts} color="#BAE6FD" lineWidth={1.2} transparent opacity={0.9} />
    </>
  );
}

/** Single minimal Champagne Gold orbital ring */
function GoldOrbitRing() {
  const points = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 96; i += 1) {
      const a = (i / 96) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * 2.35, 0, Math.sin(a) * 2.35));
    }
    return pts;
  }, []);

  return (
    <group rotation={[Math.PI / 2.6, 0.2, 0]}>
      <Line points={points} color="#D4AF37" lineWidth={1.2} transparent opacity={0.35} />
    </group>
  );
}

/** Clean geo-located Edmonton neighborhood pin on the sphere */
function GeoNeighborhoodPin({ node, position, isSelected, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const orbRef = useRef();
  const accent = isSelected ? '#D4AF37' : node.color;

  useFrame(() => {
    if (!orbRef.current) return;
    const s = isSelected ? 1.45 : hovered ? 1.25 : 1;
    orbRef.current.scale.lerp(new THREE.Vector3(s, s, s), 0.12);
  });

  const surfacePt = useMemo(() => {
    const v = new THREE.Vector3(...position).normalize().multiplyScalar(1.52);
    return [v.x, v.y, v.z];
  }, [position]);

  return (
    <group>
      {/* Short radial pin stem from sphere surface to node */}
      <Line
        points={[surfacePt, position]}
        color={accent}
        lineWidth={isSelected ? 1.8 : 1}
        transparent
        opacity={isSelected ? 0.85 : 0.4}
      />

      <mesh
        ref={orbRef}
        position={position}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[0.1, 20, 20]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={isSelected ? 2.4 : hovered ? 1.8 : 1.1}
          roughness={0.2}
          metalness={0.5}
        />
      </mesh>

      <Html position={position} center distanceFactor={9.2} style={{ pointerEvents: 'auto' }}>
        <button
          type="button"
          onClick={() => onSelect(node)}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-xl transition-all duration-200 ${
            isSelected
              ? 'border-[#D4AF37] bg-[#D4AF37]/25 text-[#F8FAFC] shadow-[0_0_20px_rgba(212,175,55,0.45)]'
              : 'border-white/20 bg-[#07090E]/82 text-slate-200 hover:border-[#38BDF8]/70 hover:bg-[#38BDF8]/15 hover:text-white'
          }`}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
          />
          <span>{node.name}</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
            {node.count}
          </span>
        </button>
      </Html>
    </group>
  );
}

function SimpleEdmontonSphereScene({ geoNodes, selectedNodeId, onSelectNode }) {
  const controlsRef = useRef();
  const { camera } = useThree();

  const activeNode = useMemo(
    () => geoNodes.find((n) => n.id === selectedNodeId) || null,
    [geoNodes, selectedNodeId],
  );

  const desiredCam = useMemo(() => {
    if (!activeNode) return new THREE.Vector3(0, 0.35, 5.8);
    const v = new THREE.Vector3(...activeNode.spherePos).normalize().multiplyScalar(5.0);
    v.y += 0.25;
    return v;
  }, [activeNode]);

  useFrame(() => {
    if (activeNode && controlsRef.current) {
      camera.position.lerp(desiredCam, 0.04);
      controlsRef.current.update();
    }
  });

  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[5, 5, 6]} intensity={1.7} color="#38BDF8" />
      <pointLight position={[-5, -4, -5]} intensity={1.3} color="#D4AF37" />
      <Stars radius={42} depth={26} count={1100} factor={2.2} saturation={0.1} fade speed={0.35} />

      {/* Clean obsidian glass globe */}
      <mesh>
        <sphereGeometry args={[1.48, 44, 44]} />
        <meshStandardMaterial
          color="#0B1220"
          emissive="#0C2A45"
          emissiveIntensity={0.45}
          metalness={0.85}
          roughness={0.22}
          transparent
          opacity={0.86}
        />
      </mesh>

      {/* Subtle wireframe texture */}
      <mesh>
        <icosahedronGeometry args={[1.51, 2]} />
        <meshBasicMaterial color="#38BDF8" wireframe transparent opacity={0.12} />
      </mesh>

      {/* Real Edmonton North Saskatchewan River wrapped across the front of the globe */}
      <RiverOnSphere />
      <GoldOrbitRing />

      {/* Geo-located Edmonton neighborhood pins */}
      {geoNodes.map((node) => (
        <GeoNeighborhoodPin
          key={node.id}
          node={node}
          position={node.spherePos}
          isSelected={selectedNodeId === node.id}
          onSelect={onSelectNode}
        />
      ))}

      <OrbitControls
        ref={controlsRef}
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        minPolarAngle={Math.PI * 0.25}
        maxPolarAngle={Math.PI * 0.75}
      />
    </>
  );
}

/** Simple, sleek mobile fallback */
function MobileSphereFallback({ geoNodes, selectedNodeId, onSelectNode }) {
  return (
    <div className="relative flex min-h-[320px] w-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-[#0A0E17]/90 p-5 shadow-glass">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute h-64 w-64 rounded-full border border-dashed border-cyanGlow/25"
      />
      <div className="pointer-events-none absolute h-44 w-44 rounded-full border border-gold/30" />

      <div className="relative z-10 mb-4 text-center">
        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-cyanGlow">
          Edmonton Areas
        </span>
        <p className="mt-1 text-xs text-slate-300">Tap any neighborhood to see active homes</p>
      </div>

      <div className="relative z-10 grid w-full max-w-md grid-cols-2 gap-2.5">
        {geoNodes.map((node) => {
          const active = selectedNodeId === node.id;
          return (
            <motion.button
              key={node.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onSelectNode(node)}
              className={`flex items-center justify-between rounded-2xl border px-3 py-2.5 text-left backdrop-blur-md transition-all ${
                active
                  ? 'border-gold bg-gold/20 text-white shadow-gold'
                  : 'border-white/15 bg-[#07090E]/75 text-slate-200 hover:border-cyanGlow/50'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 truncate text-xs font-semibold">
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: active ? '#D4AF37' : node.color }}
                  />
                  <span className="truncate">{node.name}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">{node.avgPrice} avg</div>
              </div>
              <span className="ml-2 rounded-lg bg-white/10 px-1.5 py-0.5 text-[11px] font-semibold text-slate-200">
                {node.count}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export default function HeroSphere({
  listings = [],
  nodes = [],
  selectedNodeId,
  onSelectNode,
  onResetSelection,
  onBookConsult,
  feedSource,
}) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Place top 8 live neighborhoods using their real Edmonton GPS coordinates on the front of the sphere
  const geoNodes = useMemo(() => {
    const top = nodes.slice(0, 8);
    return top.map((node, i) => {
      const items = listings.filter((l) => (l.Neighborhood || '').trim() === node.name);
      const withGeo = items.filter(
        (l) => Number.isFinite(Number(l.Latitude)) && Number.isFinite(Number(l.Longitude)) && Number(l.Latitude) !== 0,
      );

      let spherePos;
      if (withGeo.length > 0) {
        const avgLat = withGeo.reduce((s, l) => s + Number(l.Latitude), 0) / withGeo.length;
        const avgLng = withGeo.reduce((s, l) => s + Number(l.Longitude), 0) / withGeo.length;
        spherePos = latLngToSphere(avgLat, avgLng, 2.02);
      } else {
        // Gentle ring fallback on the front face
        const angle = (i / Math.max(top.length, 1)) * Math.PI * 2 - Math.PI / 2;
        spherePos = [Math.cos(angle) * 1.4, Math.sin(angle) * 1.05, 1.35];
      }

      return { ...node, spherePos };
    });
  }, [nodes, listings]);

  const activeNode = geoNodes.find((n) => n.id === selectedNodeId) || null;

  const fallback = (
    <MobileSphereFallback
      geoNodes={geoNodes}
      selectedNodeId={selectedNodeId}
      onSelectNode={onSelectNode}
    />
  );

  return (
    <section
      id="sphere"
      className="relative overflow-hidden bg-radial-obsidian pb-12 pt-28 md:pb-16 md:pt-32"
    >
      <div className="spatial-grid-bg pointer-events-none absolute inset-0 opacity-45" />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 md:px-6 lg:grid-cols-12">
        {/* Left Headline + Advisor Badge + Social Links */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-cyanGlow/30 bg-cyanGlow/10 px-3.5 py-1.5 text-xs font-medium text-cyanGlow">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {feedSource === 'live'
                ? 'Interactive Edmonton MLS® Sphere'
                : 'Edmonton MLS® Sphere (Demo)'}
            </span>
          </div>

          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F8FAFC] sm:text-5xl xl:text-[54px]">
            Edmonton Real Estate,{' '}
            <span className="bg-gradient-to-r from-[#D4AF37] via-[#F2D980] to-[#38BDF8] bg-clip-text text-transparent">
              Reimagined in 3D.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 md:text-base">
            Explore Edmonton’s active neighborhoods placed right where they belong along the River
            Valley. Tap any area to view homes right below.
          </p>

          {/* Compact Hero Advisor Badge + Socials */}
          <div className="obsidian-glass-strong mt-6 max-w-md rounded-2xl border-white/15 p-4">
            <div className="flex items-center gap-3.5">
              <AgentAvatar size="md" showStatus />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-bold text-white">
                  {siteConfig.agentName}, {siteConfig.agentTitle}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {siteConfig.brokerageName} • {siteConfig.city}
                </p>
              </div>
            </div>
            <div className="mt-3.5 grid grid-cols-3 gap-2 text-xs font-semibold">
              <a
                href={`tel:${siteConfig.phone.replace(/[^\d+]/g, '')}`}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 text-slate-200 transition-colors hover:border-cyanGlow/50 hover:text-white"
              >
                <Phone className="h-3.5 w-3.5 text-cyanGlow" />
                Call
              </a>
              <a
                href={`mailto:${siteConfig.email}`}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 text-slate-200 transition-colors hover:border-gold/50 hover:text-white"
              >
                <Mail className="h-3.5 w-3.5 text-gold" />
                Email
              </a>
              <button
                type="button"
                onClick={() => onBookConsult('Book Consult — Hero Badge')}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#E6C866] to-[#D4AF37] py-2 text-[#07090E] shadow-gold transition-all hover:brightness-110"
              >
                <Calendar className="h-3.5 w-3.5" />
                Book
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] font-medium text-slate-300">
              <a
                href={siteConfig.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] py-1.5 transition-colors hover:border-gold/50 hover:text-white"
              >
                <Instagram className="h-3.5 w-3.5 text-gold" />
                Instagram
              </a>
              <a
                href={siteConfig.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] py-1.5 transition-colors hover:border-cyanGlow/50 hover:text-white"
              >
                <Facebook className="h-3.5 w-3.5 text-cyanGlow" />
                Facebook
              </a>
              <a
                href={siteConfig.social.google}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] py-1.5 transition-colors hover:border-gold/50 hover:text-white"
              >
                <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                5.0 Google
              </a>
            </div>
          </div>

          {selectedNodeId && (
            <div className="mt-4">
              <button
                type="button"
                onClick={onResetSelection}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyanGlow hover:underline"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset View
              </button>
            </div>
          )}
        </motion.div>

        {/* Right Clean Glowing Edmonton Geo-Sphere */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="relative lg:col-span-7"
        >
          {isMobile ? (
            fallback
          ) : (
            <div className="relative h-[460px] w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#080C14]/70 shadow-glass md:h-[520px]">
              <CanvasErrorBoundary fallback={fallback}>
                <Canvas
                  camera={{ position: [0, 0.35, 5.8], fov: 44 }}
                  dpr={[1, 2]}
                  gl={{ antialias: true, alpha: true }}
                >
                  <Suspense fallback={null}>
                    <SimpleEdmontonSphereScene
                      geoNodes={geoNodes}
                      selectedNodeId={selectedNodeId}
                      onSelectNode={onSelectNode}
                    />
                  </Suspense>
                </Canvas>
              </CanvasErrorBoundary>

              <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
                <div className="obsidian-glass pointer-events-auto rounded-2xl px-4 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyanGlow">
                    {activeNode ? 'Selected Area' : 'Edmonton River Valley Sphere'}
                  </p>
                  <p className="mt-0.5 font-display text-sm font-semibold text-white">
                    {activeNode
                      ? `${activeNode.name} — ${activeNode.tagline}`
                      : 'Drag to spin • Tap any neighborhood to browse homes'}
                  </p>
                </div>

                {activeNode && (
                  <div className="obsidian-glass rounded-2xl px-4 py-2.5 text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Average Price
                    </p>
                    <p className="mt-0.5 font-display text-sm font-bold text-gold">
                      {activeNode.avgPrice}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
