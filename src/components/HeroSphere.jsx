import React, { useRef, useState, useMemo, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, Float, Stars, Line } from '@react-three/drei';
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
import { AgentAvatar } from './AdvisorSection';

/** Golden-angle Fibonacci spacing so every neighborhood pill has crisp breathing room */
function fibonacciSpherePos(index, count, radius = 2.42) {
  if (count <= 1) return [0, 0, radius];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const y = 1 - (index / (count - 1)) * 2;
  const clampedY = y * 0.72;
  const r = Math.sqrt(Math.max(1 - clampedY * clampedY, 0));
  const theta = goldenAngle * index;
  return [
    Math.cos(theta) * r * radius,
    clampedY * radius,
    Math.sin(theta) * r * radius,
  ];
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

/** Satin Apple-style glass orbital ring */
function GlassOrbitRing({ radius, rotation, color, opacity = 0.35 }) {
  const points = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 128; i += 1) {
      const a = (i / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    return pts;
  }, [radius]);

  return (
    <group rotation={rotation}>
      <Line points={points} color={color} lineWidth={1.25} transparent opacity={opacity} />
    </group>
  );
}

/** Smooth floating neighborhood node with frosted glass pill */
function GlassNeighborhoodNode({ node, isSelected, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const orbRef = useRef();
  const accent = isSelected ? '#D4AF37' : node.color;

  useFrame((state) => {
    if (!orbRef.current) return;
    const t = state.clock.getElapsedTime();
    const target = isSelected ? 1.55 : hovered ? 1.32 : 1 + Math.sin(t * 2 + node.pos[0]) * 0.05;
    orbRef.current.scale.lerp(new THREE.Vector3(target, target, target), 0.12);
  });

  const surfacePt = useMemo(() => {
    const v = new THREE.Vector3(...node.pos).normalize().multiplyScalar(1.48);
    return [v.x, v.y, v.z];
  }, [node.pos]);

  return (
    <Float speed={1.2} rotationIntensity={0.08} floatIntensity={0.18}>
      <group>
        {/* Hairline beam connecting pill to the frosted glass sphere */}
        <Line
          points={[surfacePt, node.pos]}
          color={accent}
          lineWidth={isSelected ? 1.8 : hovered ? 1.3 : 0.8}
          transparent
          opacity={isSelected ? 0.82 : hovered ? 0.6 : 0.25}
        />

        {/* Specular pearl/glass dot */}
        <mesh
          ref={orbRef}
          position={node.pos}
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
          <sphereGeometry args={[0.105, 24, 24]} />
          <meshPhysicalMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={isSelected ? 2.0 : hovered ? 1.4 : 0.85}
            roughness={0.08}
            metalness={0.2}
            clearcoat={1}
            clearcoatRoughness={0.05}
          />
        </mesh>

        {/* Crisp frosted glass pill label */}
        <Html position={node.pos} center distanceFactor={9.4} style={{ pointerEvents: 'auto' }}>
          <button
            type="button"
            onClick={() => onSelect(node)}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-semibold shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-2xl transition-all duration-200 ${
              isSelected
                ? 'scale-105 border-[#D4AF37]/90 bg-[#D4AF37]/25 text-white shadow-[0_0_24px_rgba(212,175,55,0.42)]'
                : hovered
                  ? 'scale-105 border-white/40 bg-white/15 text-white'
                  : 'border-white/20 bg-white/[0.08] text-slate-100 hover:border-white/40'
            }`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
            />
            <span>{node.name}</span>
            <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-medium text-white/90">
              {node.count}
            </span>
          </button>
        </Html>
      </group>
    </Float>
  );
}

/** Apple Liquid-Glass Obsidian Sphere Scene */
function LiquidGlassSphereScene({ spacedNodes, selectedNodeId, onSelectNode }) {
  const groupRef = useRef();
  const innerRef = useRef();
  const controlsRef = useRef();
  const { camera } = useThree();

  const activeNode = useMemo(
    () => spacedNodes.find((n) => n.id === selectedNodeId) || null,
    [spacedNodes, selectedNodeId],
  );

  const desiredCam = useMemo(() => {
    if (!activeNode) return new THREE.Vector3(0, 0.35, 6.2);
    const v = new THREE.Vector3(...activeNode.pos).normalize().multiplyScalar(5.45);
    v.y += 0.25;
    return v;
  }, [activeNode]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current && !activeNode) {
      groupRef.current.rotation.y += delta * 0.08;
    }
    if (innerRef.current) {
      innerRef.current.rotation.y -= delta * 0.14;
      const pulse = 1 + Math.sin(t * 1.4) * 0.03;
      innerRef.current.scale.set(pulse, pulse, pulse);
    }
    if (activeNode && controlsRef.current) {
      camera.position.lerp(desiredCam, 0.04);
      controlsRef.current.update();
    }
  });

  return (
    <>
      {/* Studio Apple-style rim & specular lighting */}
      <ambientLight intensity={0.38} />
      <directionalLight position={[5, 7, 6]} intensity={2.2} color="#E0F2FE" />
      <pointLight position={[-6, -4, 4]} intensity={1.8} color="#D4AF37" />
      <pointLight position={[5, -2, -5]} intensity={1.6} color="#38BDF8" />
      <Stars radius={42} depth={26} count={900} factor={2.1} saturation={0.05} fade speed={0.25} />

      <group ref={groupRef}>
        {/* Soft luminous inner liquid core */}
        <mesh ref={innerRef}>
          <sphereGeometry args={[0.92, 48, 48]} />
          <meshStandardMaterial
            color="#0F2942"
            emissive="#1D4E7A"
            emissiveIntensity={0.9}
            roughness={0.35}
            metalness={0.3}
            transparent
            opacity={0.72}
          />
        </mesh>

        {/* Subtle golden halo ring hugging the inner core */}
        <mesh rotation={[Math.PI / 2.2, 0.3, 0]}>
          <torusGeometry args={[1.15, 0.012, 16, 100]} />
          <meshStandardMaterial
            color="#D4AF37"
            emissive="#D4AF37"
            emissiveIntensity={0.9}
            metalness={0.9}
            roughness={0.15}
          />
        </mesh>

        {/* Outer Apple-style frosted obsidian liquid-glass shell */}
        <mesh>
          <sphereGeometry args={[1.48, 64, 64]} />
          <meshPhysicalMaterial
            color="#94A3B8"
            roughness={0.09}
            metalness={0.12}
            transmission={0.72}
            thickness={1.4}
            ior={1.38}
            clearcoat={1}
            clearcoatRoughness={0.04}
            transparent
            opacity={0.44}
            reflectivity={0.95}
          />
        </mesh>

        {/* Whisper-thin hairline wireframe inside the glass edge */}
        <mesh>
          <icosahedronGeometry args={[1.49, 2]} />
          <meshBasicMaterial color="#BAE6FD" wireframe transparent opacity={0.07} />
        </mesh>

        {/* Satin orbital rings */}
        <GlassOrbitRing radius={2.26} rotation={[Math.PI / 2.65, 0.22, 0]} color="#D4AF37" opacity={0.34} />
        <GlassOrbitRing radius={2.62} rotation={[-Math.PI / 3.1, -0.38, 0.14]} color="#38BDF8" opacity={0.22} />

        {/* Evenly spaced glass neighborhood pills */}
        {spacedNodes.map((node) => (
          <GlassNeighborhoodNode
            key={node.id}
            node={node}
            isSelected={selectedNodeId === node.id}
            onSelect={onSelectNode}
          />
        ))}
      </group>

      <OrbitControls
        ref={controlsRef}
        enableZoom={false}
        enablePan={false}
        autoRotate={!activeNode}
        autoRotateSpeed={0.25}
        enableDamping
        dampingFactor={0.06}
        minPolarAngle={Math.PI * 0.25}
        maxPolarAngle={Math.PI * 0.75}
      />
    </>
  );
}

/** Sleek Apple-glass mobile fallback */
function MobileGlassFallback({ spacedNodes, selectedNodeId, onSelectNode }) {
  return (
    <div className="relative flex min-h-[320px] w-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-white/[0.06] via-[#0B1220]/90 to-[#07090E]/95 p-5 shadow-glass backdrop-blur-2xl">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute h-64 w-64 rounded-full border border-white/15"
      />
      <div className="pointer-events-none absolute h-44 w-44 rounded-full bg-gradient-to-br from-cyanGlow/20 to-gold/15 blur-2xl" />

      <div className="relative z-10 mb-4 text-center">
        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-cyanGlow">
          Edmonton Areas
        </span>
        <p className="mt-1 text-xs text-slate-300">Tap any neighborhood to see active homes</p>
      </div>

      <div className="relative z-10 grid w-full max-w-md grid-cols-2 gap-2.5">
        {spacedNodes.map((node) => {
          const active = selectedNodeId === node.id;
          return (
            <motion.button
              key={node.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onSelectNode(node)}
              className={`flex items-center justify-between rounded-2xl border px-3 py-2.5 text-left backdrop-blur-xl transition-all ${
                active
                  ? 'border-gold bg-gold/20 text-white shadow-gold'
                  : 'border-white/15 bg-white/[0.06] text-slate-100 hover:border-white/30'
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
              <span className="ml-2 rounded-full bg-white/15 px-1.5 py-0.5 text-[11px] font-semibold text-white">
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

  // Keep the clean, evenly-spaced placement around the frosted glass sphere (12 Edmonton areas)
  const spacedNodes = useMemo(() => {
    const top = nodes.slice(0, 12);
    return top.map((node, i) => ({
      ...node,
      pos: fibonacciSpherePos(i, top.length, 2.52),
    }));
  }, [nodes]);

  const activeNode = spacedNodes.find((n) => n.id === selectedNodeId) || null;

  const fallback = (
    <MobileGlassFallback
      spacedNodes={spacedNodes}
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
            Spin our glass globe of Edmonton’s top active neighborhoods. Tap any area to focus and
            browse live homes right below.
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

        {/* Right Apple-Style Liquid Glass Sphere */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="relative lg:col-span-7"
        >
          {isMobile ? (
            fallback
          ) : (
            <div className="relative h-[460px] w-full overflow-hidden rounded-[2rem] border border-white/15 bg-gradient-to-br from-white/[0.04] via-[#090E18]/75 to-[#06080D]/90 shadow-glass backdrop-blur-2xl md:h-[520px]">
              <CanvasErrorBoundary fallback={fallback}>
                <Canvas
                  camera={{ position: [0, 0.35, 6.2], fov: 44 }}
                  dpr={[1, 2]}
                  gl={{ antialias: true, alpha: true }}
                >
                  <Suspense fallback={null}>
                    <LiquidGlassSphereScene
                      spacedNodes={spacedNodes}
                      selectedNodeId={selectedNodeId}
                      onSelectNode={onSelectNode}
                    />
                  </Suspense>
                </Canvas>
              </CanvasErrorBoundary>

              <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
                <div className="obsidian-glass pointer-events-auto rounded-2xl px-4 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyanGlow">
                    {activeNode ? 'Selected Area' : 'Interactive Glass Sphere'}
                  </p>
                  <p className="mt-0.5 font-display text-sm font-semibold text-white">
                    {activeNode
                      ? `${activeNode.name} — ${activeNode.tagline}`
                      : 'Drag to spin • Tap any neighborhood to explore'}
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
