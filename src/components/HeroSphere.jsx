import React, { useRef, useState, useMemo, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, Line } from '@react-three/drei';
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
import { RIVER_WAYPOINTS, HENDAY_WAYPOINTS, geoToMapXZ } from '../utils/sphereData';
import { AgentAvatar } from './AdvisorSection';

const LENS_OPTIONS = [
  { key: 'communities', label: 'Communities' },
  { key: 'prices', label: 'Price Tiers' },
  { key: 'types', label: 'Property Types' },
];

/** Error Boundary so WebGL context issues fall back gracefully */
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

/** Glowing North Saskatchewan River Valley ribbon */
function EdmontonRiver() {
  const curve = useMemo(() => {
    const pts = RIVER_WAYPOINTS.map(([lat, lng]) => {
      const [x, z] = geoToMapXZ(lat, lng);
      return new THREE.Vector3(x, 0.03, z);
    });
    return new THREE.CatmullRomCurve3(pts);
  }, []);

  const linePts = useMemo(() => curve.getPoints(90), [curve]);

  return (
    <group>
      {/* Soft valley glow */}
      <mesh>
        <tubeGeometry args={[curve, 72, 0.16, 8, false]} />
        <meshBasicMaterial color="#0284C7" transparent opacity={0.2} />
      </mesh>
      {/* Crisp glowing river core */}
      <mesh>
        <tubeGeometry args={[curve, 72, 0.055, 8, false]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={1.6}
          roughness={0.15}
          metalness={0.4}
        />
      </mesh>
      <Line points={linePts} color="#BAE6FD" lineWidth={1.2} transparent opacity={0.75} />
    </group>
  );
}

/** Subtle Champagne Gold Anthony Henday ring road */
function HendayRing() {
  const pts = useMemo(() => {
    const raw = HENDAY_WAYPOINTS.map(([lat, lng]) => {
      const [x, z] = geoToMapXZ(lat, lng);
      return new THREE.Vector3(x, 0.025, z);
    });
    return new THREE.CatmullRomCurve3(raw, true).getPoints(110);
  }, []);

  return <Line points={pts} color="#D4AF37" lineWidth={1.6} transparent opacity={0.48} />;
}

/** Minimal Downtown Edmonton skyline accent right on the north bank of the river */
function DowntownSkyline() {
  const towers = useMemo(
    () => [
      { pos: [0.02, -0.05], h: 0.42, w: 0.1 },
      { pos: [-0.14, -0.08], h: 0.34, w: 0.09 },
      { pos: [0.16, -0.1], h: 0.28, w: 0.09 },
      { pos: [-0.04, -0.19], h: 0.24, w: 0.08 },
      { pos: [0.11, 0.02], h: 0.22, w: 0.08 },
      { pos: [-0.25, -0.02], h: 0.18, w: 0.07 },
    ],
    [],
  );

  return (
    <group>
      {towers.map((t, i) => (
        <mesh key={i} position={[t.pos[0], t.h / 2 + 0.02, t.pos[1]]}>
          <boxGeometry args={[t.w, t.h, t.w]} />
          <meshStandardMaterial
            color="#1E293B"
            emissive="#38BDF8"
            emissiveIntensity={0.28}
            metalness={0.8}
            roughness={0.25}
            transparent
            opacity={0.88}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Elevated 3D GPS Pin Pillar for each live community / tier / type */
function MapPinPillar({ node, isSelected, onSelect, maxCount }) {
  const [hovered, setHovered] = useState(false);
  const orbRef = useRef();

  const pillarHeight = 0.28 + (node.count / Math.max(maxCount, 1)) * 0.85;
  const accent = isSelected ? '#D4AF37' : node.color;

  useFrame((state) => {
    if (!orbRef.current) return;
    const t = state.clock.getElapsedTime();
    const bob = Math.sin(t * 2.4 + node.coords[0] * 2) * 0.03;
    orbRef.current.position.y = pillarHeight + 0.08 + bob + (isSelected ? 0.1 : 0);
    const s = isSelected ? 1.38 : hovered ? 1.2 : 1;
    orbRef.current.scale.lerp(new THREE.Vector3(s, s, s), 0.12);
  });

  return (
    <group position={[node.coords[0], 0.02, node.coords[2]]}>
      {/* Ground pulse ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[isSelected ? 0.16 : 0.1, isSelected ? 0.24 : 0.15, 28]} />
        <meshBasicMaterial
          color={accent}
          transparent
          opacity={isSelected ? 0.85 : hovered ? 0.55 : 0.28}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Vertical glowing glass pillar */}
      <mesh
        position={[0, pillarHeight / 2, 0]}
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
        <cylinderGeometry args={[0.028, 0.042, pillarHeight, 12]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={isSelected ? 1.9 : hovered ? 1.4 : 0.85}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Glowing pin head orb */}
      <mesh
        ref={orbRef}
        position={[0, pillarHeight + 0.08, 0]}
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
        <sphereGeometry args={[0.095, 20, 20]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={isSelected ? 2.4 : hovered ? 1.8 : 1.15}
          roughness={0.2}
          metalness={0.6}
        />
      </mesh>

      {/* Crisp floating label */}
      <Html
        position={[0, pillarHeight + (isSelected ? 0.42 : 0.34), 0]}
        center
        distanceFactor={8.5}
        style={{ pointerEvents: 'auto' }}
      >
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

/** Subtle glowing Edmonton street grid on the obsidian slab */
function CityBaseSlab() {
  const gridLines = useMemo(() => {
    const lines = [];
    for (let x = -3; x <= 3; x += 0.6) {
      lines.push([
        [x, 0.012, -2.6],
        [x, 0.012, 2.6],
      ]);
    }
    for (let z = -2.4; z <= 2.4; z += 0.6) {
      lines.push([
        [-3.2, 0.012, z],
        [3.2, 0.012, z],
      ]);
    }
    return lines;
  }, []);

  return (
    <group>
      {/* Tilted dark obsidian slab */}
      <mesh position={[0, -0.06, 0]}>
        <boxGeometry args={[6.8, 0.12, 5.6]} />
        <meshStandardMaterial
          color="#0A101D"
          emissive="#091529"
          emissiveIntensity={0.45}
          metalness={0.85}
          roughness={0.32}
        />
      </mesh>
      {/* Subtle outer gold frame trim */}
      <Line
        points={[
          [-3.4, 0.01, -2.8],
          [3.4, 0.01, -2.8],
          [3.4, 0.01, 2.8],
          [-3.4, 0.01, 2.8],
          [-3.4, 0.01, -2.8],
        ]}
        color="#D4AF37"
        lineWidth={1.1}
        transparent
        opacity={0.28}
      />
      {/* City avenue grid */}
      {gridLines.map((pts, i) => (
        <Line key={i} points={pts} color="#38BDF8" lineWidth={0.6} transparent opacity={0.1} />
      ))}
    </group>
  );
}

function EdmontonMapScene({ nodes, selectedNodeId, onSelectNode }) {
  const controlsRef = useRef();
  const { camera } = useThree();

  const maxCount = useMemo(() => Math.max(...nodes.map((n) => n.count), 1), [nodes]);
  const activeNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId],
  );

  const desiredTarget = useMemo(() => {
    if (!activeNode) return new THREE.Vector3(0, 0.1, 0);
    return new THREE.Vector3(activeNode.coords[0] * 0.55, 0.25, activeNode.coords[2] * 0.55);
  }, [activeNode]);

  const desiredCam = useMemo(() => {
    if (!activeNode) return new THREE.Vector3(0.4, 4.9, 5.9);
    return new THREE.Vector3(
      activeNode.coords[0] * 0.75 + 0.6,
      3.9,
      activeNode.coords[2] * 0.75 + 4.4,
    );
  }, [activeNode]);

  useFrame(() => {
    if (activeNode && controlsRef.current) {
      camera.position.lerp(desiredCam, 0.035);
      controlsRef.current.target.lerp(desiredTarget, 0.04);
      controlsRef.current.update();
    }
  });

  return (
    <>
      <ambientLight intensity={0.55} />
      <pointLight position={[4, 7, 5]} intensity={1.7} color="#38BDF8" />
      <pointLight position={[-5, 5, -4]} intensity={1.3} color="#D4AF37" />
      <fog attach="fog" args={['#080C14', 10, 20]} />

      <CityBaseSlab />
      <EdmontonRiver />
      <HendayRing />
      <DowntownSkyline />

      {nodes.map((node) => (
        <MapPinPillar
          key={node.id}
          node={node}
          isSelected={selectedNodeId === node.id}
          onSelect={onSelectNode}
          maxCount={maxCount}
        />
      ))}

      <OrbitControls
        ref={controlsRef}
        enableZoom={false}
        enablePan={false}
        autoRotate={!activeNode}
        autoRotateSpeed={0.28}
        dampingFactor={0.07}
        enableDamping
        minPolarAngle={Math.PI * 0.18}
        maxPolarAngle={Math.PI * 0.44}
      />
    </>
  );
}

/** Lightweight SVG Edmonton Mini-Map + Bouncy Cards for Mobile */
function MobileEdmontonFallback({ nodes, selectedNodeId, onSelectNode }) {
  const activeNode = nodes.find((n) => n.id === selectedNodeId) || null;
  const toSvg = (lat, lng) => {
    const [x, z] = geoToMapXZ(lat, lng);
    return [160 + x * 42, 108 + z * 34];
  };

  const riverPath = RIVER_WAYPOINTS.map(([lat, lng], i) => {
    const [sx, sy] = toSvg(lat, lng);
    return `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
  }).join(' ');

  const hendayPath =
    HENDAY_WAYPOINTS.map(([lat, lng], i) => {
      const [sx, sy] = toSvg(lat, lng);
      return `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
    }).join(' ') + ' Z';

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0A0E17]/95 p-4 shadow-glass">
      {/* Mini SVG Edmonton River + Anthony Henday Map */}
      <div className="relative mb-4 overflow-hidden rounded-2xl border border-white/10 bg-[#070B13]">
        <svg viewBox="0 0 320 216" className="h-44 w-full">
          {/* Subtle grid */}
          <path
            d="M40 0V216 M80 0V216 M120 0V216 M160 0V216 M200 0V216 M240 0V216 M280 0V216 M0 40H320 M0 80H320 M0 120H320 M0 160H320"
            stroke="rgba(56,189,248,0.08)"
            strokeWidth="1"
          />
          {/* Anthony Henday loop */}
          <path
            d={hendayPath}
            fill="rgba(212,175,55,0.04)"
            stroke="#D4AF37"
            strokeWidth="1.6"
            strokeOpacity="0.55"
          />
          {/* North Saskatchewan River */}
          <path
            d={riverPath}
            fill="none"
            stroke="rgba(56,189,248,0.28)"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={riverPath}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Live GPS dots */}
          {nodes.map((node) => {
            const sx = 160 + node.coords[0] * 42;
            const sy = 108 + node.coords[2] * 34;
            const isActive = selectedNodeId === node.id;
            const color = isActive ? '#D4AF37' : node.color;
            return (
              <g
                key={node.id}
                onClick={() => onSelectNode(node)}
                style={{ cursor: 'pointer' }}
              >
                <circle cx={sx} cy={sy} r={isActive ? 10 : 6.5} fill={color} opacity="0.28" />
                <circle cx={sx} cy={sy} r={isActive ? 5 : 3.8} fill={color} stroke="#07090E" strokeWidth="1" />
              </g>
            );
          })}
        </svg>
        <div className="absolute left-3 top-2.5 rounded-full border border-white/15 bg-[#07090E]/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-cyanGlow backdrop-blur-md">
          Edmonton • River Valley &amp; Henday
        </div>
        {activeNode && (
          <div className="absolute bottom-2.5 left-3 right-3 rounded-xl border border-gold/40 bg-[#07090E]/85 px-3 py-1.5 text-center text-[11px] font-semibold text-white backdrop-blur-md">
            <span className="text-gold">{activeNode.name}</span> — {activeNode.avgPrice} avg (
            {activeNode.count} {activeNode.count === 1 ? 'home' : 'homes'})
          </div>
        )}
      </div>

      {/* Tap-friendly Edmonton area cards */}
      <div className="grid grid-cols-2 gap-2.5">
        {nodes.map((node, idx) => {
          const active = selectedNodeId === node.id;
          return (
            <motion.button
              key={node.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
              whileTap={{ scale: 0.94 }}
              onClick={() => onSelectNode(node)}
              className={`flex items-center justify-between rounded-2xl border px-3 py-2.5 text-left transition-all ${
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
  nodes,
  lens,
  onLensChange,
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

  const activeNode = nodes.find((n) => n.id === selectedNodeId) || null;

  const fallback = (
    <MobileEdmontonFallback
      nodes={nodes}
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
        {/* Left Headline + Option A Compact Hero Advisor Badge */}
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
                ? 'Interactive Edmonton MLS® Map'
                : 'Edmonton MLS® Map (Demo)'}
            </span>
          </div>

          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F8FAFC] sm:text-5xl xl:text-[54px]">
            Edmonton Real Estate,{' '}
            <span className="bg-gradient-to-r from-[#D4AF37] via-[#F2D980] to-[#38BDF8] bg-clip-text text-transparent">
              Reimagined in 3D.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 md:text-base">
            Spin our live 3D map of Edmonton featuring the River Valley and Anthony Henday. Tap
            any neighborhood pin to see active homes right below.
          </p>

          {/* Option A — Compact Hero Advisor Badge */}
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

            {/* Social Links Row */}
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

        {/* Right Interactive 3D Edmonton Map Column */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="relative lg:col-span-7"
        >
          {/* Lens Switcher Bar */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#0A0F1A]/90 p-1 backdrop-blur-xl">
              {LENS_OPTIONS.map((opt) => {
                const active = lens === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => onLensChange(opt.key)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-cyanGlow/20 text-cyanGlow shadow-[0_0_12px_rgba(56,189,248,0.28)]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2 w-2 rounded-full bg-gold" /> Henday / $900K+
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2 w-2 rounded-full bg-cyanGlow" /> River / &lt; $900K
              </span>
            </div>
          </div>

          {isMobile ? (
            fallback
          ) : (
            <div className="relative h-[460px] w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#080C14]/80 shadow-glass md:h-[520px]">
              <CanvasErrorBoundary fallback={fallback}>
                <Canvas
                  camera={{ position: [0.4, 4.9, 5.9], fov: 42 }}
                  dpr={[1, 2]}
                  gl={{ antialias: true, alpha: true }}
                >
                  <Suspense fallback={null}>
                    <EdmontonMapScene
                      nodes={nodes}
                      selectedNodeId={selectedNodeId}
                      onSelectNode={onSelectNode}
                    />
                  </Suspense>
                </Canvas>
              </CanvasErrorBoundary>

              {/* Corner HUD Overlay */}
              <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
                <div className="obsidian-glass pointer-events-auto rounded-2xl px-4 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyanGlow">
                    {activeNode ? 'Selected Area' : '3D Edmonton Map'}
                  </p>
                  <p className="mt-0.5 font-display text-sm font-semibold text-white">
                    {activeNode
                      ? `${activeNode.name} — ${activeNode.tagline}`
                      : `Showing ${nodes.length} Edmonton areas • Drag to orbit`}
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
