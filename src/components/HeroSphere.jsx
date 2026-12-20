import React, { useRef, useState, useMemo, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, Float, Stars, Line } from '@react-three/drei';
import * as THREE from 'three';
import { motion } from 'framer-motion';
import { Sparkles, RotateCcw, MapPin, Phone, Mail, Calendar, Instagram, Facebook, Star } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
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

function OrbitalRing({ radius, rotation, color, opacity = 0.25 }) {
  const points = useMemo(() => {
    const pts = [];
    const segs = 96;
    for (let i = 0; i <= segs; i += 1) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    return pts;
  }, [radius]);

  return (
    <group rotation={rotation}>
      <Line points={points} color={color} lineWidth={1.1} transparent opacity={opacity} />
    </group>
  );
}

function DynamicNode({ node, isSelected, onSelect, maxCount }) {
  const [hovered, setHovered] = useState(false);
  const meshRef = useRef();

  // Scale orb slightly by active listing count so volume stands out immediately
  const volumeFactor = 0.85 + (node.count / Math.max(maxCount, 1)) * 0.55;

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.getElapsedTime();
    const targetScale = isSelected
      ? volumeFactor * 1.45
      : hovered
        ? volumeFactor * 1.25
        : volumeFactor * (1 + Math.sin(t * 2 + node.coords[0]) * 0.06);
    meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
  });

  const accent = isSelected ? '#D4AF37' : node.color;

  return (
    <Float speed={1.5} rotationIntensity={0.12} floatIntensity={0.22}>
      <group position={node.coords}>
        {/* Beam connecting to Edmonton core sphere */}
        <Line
          points={[
            [0, 0, 0],
            [-node.coords[0] * 0.48, -node.coords[1] * 0.48, -node.coords[2] * 0.48],
          ]}
          color={accent}
          lineWidth={isSelected ? 1.8 : 0.9}
          transparent
          opacity={isSelected ? 0.78 : hovered ? 0.55 : 0.22}
        />

        {/* Core glowing orb */}
        <mesh
          ref={meshRef}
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
          <sphereGeometry args={[0.13, 24, 24]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={isSelected ? 2.4 : hovered ? 1.8 : 1.1}
            roughness={0.2}
            metalness={0.6}
          />
        </mesh>

        {/* Outer halo ring */}
        <mesh>
          <ringGeometry args={[0.18, 0.24, 32]} />
          <meshBasicMaterial
            color={accent}
            transparent
            opacity={isSelected ? 0.8 : hovered ? 0.5 : 0.2}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Floating HTML glass pill */}
        <Html distanceFactor={9.6} center style={{ pointerEvents: 'auto' }}>
          <button
            type="button"
            onClick={() => onSelect(node)}
            className={`group flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-xl transition-all duration-200 ${
              isSelected
                ? 'border-[#D4AF37] bg-[#D4AF37]/25 text-[#F8FAFC] shadow-[0_0_20px_rgba(212,175,55,0.45)]'
                : 'border-white/20 bg-[#07090E]/80 text-slate-200 hover:border-[#38BDF8]/60 hover:bg-[#38BDF8]/15 hover:text-white'
            }`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
            />
            <span>{node.name}</span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
              {node.count}
            </span>
          </button>
        </Html>
      </group>
    </Float>
  );
}

function SphereScene({ nodes, selectedNodeId, onSelectNode }) {
  const groupRef = useRef();
  const controlsRef = useRef();
  const { camera } = useThree();

  const maxCount = useMemo(
    () => Math.max(...nodes.map((n) => n.count), 1),
    [nodes],
  );

  const activeNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId],
  );

  const desiredCameraPos = useMemo(() => {
    if (!activeNode) return new THREE.Vector3(0, 0.55, 6.4);
    const v = new THREE.Vector3(...activeNode.coords).normalize().multiplyScalar(5.5);
    v.y += 0.45;
    return v;
  }, [activeNode]);

  useFrame((_, delta) => {
    if (groupRef.current && !activeNode) {
      groupRef.current.rotation.y += delta * 0.09;
    }
    if (activeNode) {
      camera.position.lerp(desiredCameraPos, 0.04);
      if (controlsRef.current) controlsRef.current.update();
    }
  });

  return (
    <>
      <ambientLight intensity={0.45} />
      <pointLight position={[6, 6, 6]} intensity={1.8} color="#38BDF8" />
      <pointLight position={[-6, -4, -5]} intensity={1.4} color="#D4AF37" />
      <Stars radius={42} depth={28} count={1400} factor={2.6} saturation={0.1} fade speed={0.4} />

      <group ref={groupRef}>
        <mesh>
          <sphereGeometry args={[1.38, 40, 40]} />
          <meshStandardMaterial
            color="#0B1220"
            emissive="#0C2A45"
            emissiveIntensity={0.45}
            metalness={0.85}
            roughness={0.22}
            transparent
            opacity={0.82}
          />
        </mesh>

        <mesh>
          <icosahedronGeometry args={[1.64, 2]} />
          <meshBasicMaterial color="#38BDF8" wireframe transparent opacity={0.15} />
        </mesh>

        <OrbitalRing radius={2.35} rotation={[Math.PI / 2.6, 0.25, 0]} color="#D4AF37" opacity={0.32} />
        <OrbitalRing radius={2.8} rotation={[-Math.PI / 3.2, -0.45, 0.18]} color="#38BDF8" opacity={0.2} />

        {nodes.map((node) => (
          <DynamicNode
            key={node.id}
            node={node}
            isSelected={selectedNodeId === node.id}
            onSelect={onSelectNode}
            maxCount={maxCount}
          />
        ))}
      </group>

      <OrbitControls
        ref={controlsRef}
        enableZoom={false}
        enablePan={false}
        autoRotate={!activeNode}
        autoRotateSpeed={0.32}
        dampingFactor={0.07}
        enableDamping
        minPolarAngle={Math.PI * 0.22}
        maxPolarAngle={Math.PI * 0.78}
      />
    </>
  );
}

function MobileSphereFallback({ nodes, selectedNodeId, onSelectNode }) {
  const activeNode = nodes.find((n) => n.id === selectedNodeId) || null;

  return (
    <div className="relative flex min-h-[340px] w-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-[#0A0E17]/90 p-5 shadow-glass">
      {/* Lightweight animated orbital rings (zero battery drain on phones) */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute h-72 w-72 rounded-full border border-dashed border-cyanGlow/25 shadow-[0_0_80px_rgba(56,189,248,0.12)]"
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute h-52 w-52 rounded-full border border-gold/30"
      />
      <div className="pointer-events-none absolute h-24 w-24 rounded-full bg-gradient-to-br from-cyanGlow/25 via-transparent to-gold/25 blur-xl" />

      <div className="relative z-10 mb-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyanGlow/30 bg-cyanGlow/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-cyanGlow">
          <Sparkles className="h-3 w-3" />
          Edmonton Explorer
        </span>
        <p className="mt-1.5 text-xs text-slate-300">
          {activeNode
            ? `${activeNode.name} • ${activeNode.avgPrice} avg (${activeNode.count})`
            : 'Tap any area below to jump straight to homes'}
        </p>
      </div>

      <div className="relative z-10 grid w-full max-w-md grid-cols-2 gap-2.5">
        {nodes.map((node, idx) => {
          const active = selectedNodeId === node.id;
          return (
            <motion.button
              key={node.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: Math.min(idx * 0.04, 0.25) }}
              whileTap={{ scale: 0.94 }}
              onClick={() => onSelectNode(node)}
              className={`flex items-center justify-between rounded-2xl border px-3.5 py-3 text-left backdrop-blur-md transition-all ${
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
    <MobileSphereFallback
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
                ? 'Interactive Edmonton MLS® Explorer'
                : 'Edmonton MLS® Explorer (Demo)'}
            </span>
          </div>

          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F8FAFC] sm:text-5xl xl:text-[54px]">
            Edmonton Real Estate,{' '}
            <span className="bg-gradient-to-r from-[#D4AF37] via-[#F2D980] to-[#38BDF8] bg-clip-text text-transparent">
              Reimagined in 3D.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 md:text-base">
            Explore active Edmonton homes on our interactive 3D map. Switch views or tap any
            neighborhood to jump straight to listings below.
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

          {/* Quick Reset when a node is focused */}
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

        {/* Right Interactive 3D Fibonacci Sphere Column */}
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
                <i className="h-2 w-2 rounded-full bg-gold" /> $900K+ avg
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2 w-2 rounded-full bg-cyanGlow" /> Under $900K
              </span>
            </div>
          </div>

          {isMobile ? (
            fallback
          ) : (
            <div className="relative h-[460px] w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#080C14]/70 shadow-glass md:h-[520px]">
              <CanvasErrorBoundary fallback={fallback}>
                <Canvas
                  camera={{ position: [0, 0.55, 6.4], fov: 44 }}
                  dpr={[1, 2]}
                  gl={{ antialias: true, alpha: true }}
                >
                  <Suspense fallback={null}>
                    <SphereScene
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
                    {activeNode ? 'Selected Area' : 'Interactive 3D Map'}
                  </p>
                  <p className="mt-0.5 font-display text-sm font-semibold text-white">
                    {activeNode
                      ? `${activeNode.name} — ${activeNode.tagline}`
                      : `Explore ${nodes.length} Edmonton areas • Drag to spin`}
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
