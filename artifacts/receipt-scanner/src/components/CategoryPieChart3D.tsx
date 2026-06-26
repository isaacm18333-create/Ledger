import { Component, Suspense, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import { Box } from "lucide-react";
import type { Group } from "three";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type CategorySlice = {
  category: string;
  total: number;
  count: number;
};

const PALETTE = [
  "#FF2D78",
  "#2E9BFF",
  "#8BD32A",
  "#FFC400",
  "#FF8A1E",
  "#2BC4B6",
  "#A85CFF",
  "#FF5A5A",
  "#00C2A8",
  "#FFD23F",
  "#5B7CFF",
  "#FF6FB5",
  "#39D353",
  "#FF9F1C",
];

const RADIUS = 3;
const HEIGHT = 0.9;
const EXPLODE = 0.1;

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(val);

function Slice({
  startAngle,
  endAngle,
  color,
  percent,
}: {
  startAngle: number;
  endAngle: number;
  color: string;
  percent: number;
}) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.absarc(0, 0, RADIUS, startAngle, endAngle, false);
    shape.lineTo(0, 0);
    return new THREE.ExtrudeGeometry(shape, {
      depth: HEIGHT,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 3,
      curveSegments: 64,
    });
  }, [startAngle, endAngle]);

  const mid = (startAngle + endAngle) / 2;
  const ox = Math.cos(mid) * EXPLODE;
  const oz = -Math.sin(mid) * EXPLODE;
  const lx = Math.cos(mid) * (RADIUS * 0.6) + ox;
  const lz = -Math.sin(mid) * (RADIUS * 0.6) + oz;

  return (
    <group>
      <mesh
        geometry={geometry}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[ox, 0, oz]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={color}
          roughness={0.45}
          metalness={0.15}
        />
      </mesh>
      {percent >= 4 && (
        <Text
          position={[lx, HEIGHT + 0.04, lz]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.42}
          fontWeight={700}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.022}
          outlineColor="#0f172a"
        >
          {`${percent.toFixed(1)}%`}
        </Text>
      )}
    </group>
  );
}

function PieScene({ data }: { data: CategorySlice[] }) {
  const groupRef = useRef<Group>(null);
  const total = data.reduce((s, d) => s + d.total, 0);

  const slices = useMemo(() => {
    let angle = Math.PI / 2;
    return data.map((d, i) => {
      const frac = total > 0 ? d.total / total : 0;
      const start = angle;
      const end = angle + frac * Math.PI * 2;
      angle = end;
      return {
        key: d.category,
        startAngle: start,
        endAngle: end,
        color: PALETTE[i % PALETTE.length],
        percent: frac * 100,
      };
    });
  }, [data, total]);

  return (
    <Canvas
      shadows
      camera={{ position: [0, 6.5, 7.5], fov: 42 }}
      dpr={[1, 2]}
    >
      <color attach="background" args={["#f8fafc"]} />
      <ambientLight intensity={0.7} />
      <directionalLight
        position={[5, 10, 5]}
        intensity={1.1}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-6, 4, -4]} intensity={0.35} />
      <group ref={groupRef} position={[0, -0.2, 0]}>
        <Suspense fallback={null}>
          {slices.map((s) => (
            <Slice
              key={s.key}
              startAngle={s.startAngle}
              endAngle={s.endAngle}
              color={s.color}
              percent={s.percent}
            />
          ))}
        </Suspense>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.02, 0]}
          receiveShadow
        >
          <circleGeometry args={[RADIUS * 1.5, 64]} />
          <shadowMaterial opacity={0.12} />
        </mesh>
      </group>
      <OrbitControls
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.8}
        minDistance={6}
        maxDistance={14}
        maxPolarAngle={Math.PI / 2.1}
        target={[0, 0.3, 0]}
      />
    </Canvas>
  );
}

function isWebGLAvailable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

function ChartFallback() {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-2 text-center px-6 text-muted-foreground">
      <Box className="h-8 w-8 opacity-50" />
      <p className="text-sm font-medium text-foreground">
        3D view isn&apos;t available on this device
      </p>
      <p className="text-xs max-w-xs">
        Your browser doesn&apos;t support WebGL, but your category breakdown is
        listed below.
      </p>
    </div>
  );
}

class ChartErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export function CategoryPieChart3D({
  open,
  onOpenChange,
  data,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: CategorySlice[];
}) {
  const webglOk = useMemo(() => isWebGLAvailable(), []);
  const sorted = useMemo(
    () => [...data].sort((a, b) => b.total - a.total),
    [data],
  );
  const total = sorted.reduce((s, d) => s + d.total, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-3 border-b border-border">
          <DialogTitle className="text-lg">Spending by Category</DialogTitle>
          <DialogDescription>
            {total > 0
              ? `${formatCurrency(total)} across ${sorted.length} categor${sorted.length === 1 ? "y" : "ies"}. Drag to rotate.`
              : "No spending data yet — scan some receipts to see your breakdown."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col sm:flex-row">
          <div className="h-[300px] sm:h-[440px] flex-1 bg-[#f8fafc]">
            {total <= 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                Nothing to chart yet.
              </div>
            ) : webglOk ? (
              <ChartErrorBoundary fallback={<ChartFallback />}>
                <PieScene data={sorted} />
              </ChartErrorBoundary>
            ) : (
              <ChartFallback />
            )}
          </div>

          {total > 0 && (
            <div className="sm:w-64 shrink-0 border-t sm:border-t-0 sm:border-l border-border px-5 py-4 sm:max-h-[440px] overflow-y-auto">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                Categories
              </p>
              <div className="flex flex-col gap-2.5">
                {sorted.map((d, i) => {
                  const pct = total > 0 ? (d.total / total) * 100 : 0;
                  return (
                    <div
                      key={d.category}
                      className="flex items-center gap-2.5 text-sm"
                      data-testid={`legend-${d.category}`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-sm shrink-0"
                        style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
                      />
                      <span className="truncate text-foreground font-medium">
                        {d.category}
                      </span>
                      <span className="ml-auto font-mono text-xs text-muted-foreground whitespace-nowrap">
                        {pct.toFixed(1)}%
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-sm">
                <span className="font-medium text-foreground">Total</span>
                <span className="font-mono text-foreground">
                  {formatCurrency(total)}
                </span>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
