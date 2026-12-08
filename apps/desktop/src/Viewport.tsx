import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Panel, Room } from './types';
import { reportDiagnostic } from './Support';
export function Viewport({
  panels,
  room,
  selected,
  onSelect,
  dark,
}: {
  panels: Panel[];
  room: Room | null;
  selected: string | null;
  onSelect: (id: string) => void;
  dark: boolean;
}) {
  const host = useRef<HTMLDivElement>(null),
    selectRef = useRef(onSelect),
    edgesRef = useRef(new Map<string, THREE.LineBasicMaterial>()),
    renderRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    selectRef.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      reportDiagnostic('viewport.failed');
      const message = document.createElement('div');
      message.className = 'viewport-error';
      message.setAttribute('role', 'alert');
      message.textContent =
        'WebGL indisponible. Les dimensions restent accessibles dans l’inspecteur.';
      container.appendChild(message);
      return () => message.remove();
    }
    const colors = getComputedStyle(container),
      color = (token: string) => colors.getPropertyValue(token).trim();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(color('--scene'));
    const span = room
      ? Math.max(room.length_um, room.width_um, room.height_um) / 1000
      : Math.max(
          300,
          ...panels.flatMap((p) => [p.length_um / 1000, p.width_um / 1000]),
        );
    const camera = new THREE.PerspectiveCamera(38, 1, 1, 500000);
    const target = new THREE.Vector3(
      room ? room.length_um / 2000 : 0,
      room ? room.height_um / 5000 : 0,
      room ? room.width_um / 2000 : 0,
    );
    camera.position
      .copy(target)
      .add(new THREE.Vector3(span * 1.35, span * 1.15, span * 1.55));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute(
      'aria-label',
      'Scène 3D : pièce et panneaux des meubles. Glisser pour tourner, molette pour zoomer, clic droit pour déplacer.',
    );
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(target);
    controls.minDistance = span * 0.05;
    controls.maxDistance = span * 10;
    controls.update();
    const meshes: THREE.Mesh[] = [];
    const edgeMaterials = new Map<string, THREE.LineBasicMaterial>();
    edgesRef.current = edgeMaterials;
    for (const panel of panels) {
      // Rendering conversion only: manufacturing dimensions and transforms come from Rust.
      const l = panel.length_um / 1000,
        w = panel.width_um / 1000,
        t = panel.thickness_um / 1000;
      const geometry =
        panel.orientation === 'vertical'
          ? new THREE.BoxGeometry(t, l, w)
          : new THREE.BoxGeometry(l, t, w);
      const material = new THREE.MeshStandardMaterial({
        color: color('--wood'),
        roughness: 0.85,
      });
      const mesh = new THREE.Mesh(geometry, material);
      const position = panel.position_um ?? [0, 0, 0];
      mesh.position.set(
        position[0] / 1000,
        position[1] / 1000,
        position[2] / 1000,
      );
      if (!panel.furniture_id && position.every((v) => v === 0))
        mesh.position.y = t / 2;
      mesh.userData.panelId = panel.id;
      meshes.push(mesh);
      scene.add(mesh);
      const edgeMaterial = new THREE.LineBasicMaterial({
        color: color('--wood-edge'),
      });
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry),
        edgeMaterial,
      );
      edges.position.copy(mesh.position);
      scene.add(edges);
      edgeMaterials.set(panel.id, edgeMaterial);
    }
    if (room) {
      const l = room.length_um / 1000,
        w = room.width_um / 1000,
        h = room.height_um / 1000;
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(l, 1, w),
        new THREE.MeshStandardMaterial({
          color: color('--scene'),
          roughness: 1,
        }),
      );
      floor.position.set(l / 2, -2, w / 2);
      scene.add(floor);
      const walls = [
        { size: [l, h, 2], position: [l / 2, h / 2, -1] },
        { size: [2, h, w], position: [-1, h / 2, w / 2] },
      ];
      for (const wall of walls) {
        const geometry = new THREE.BoxGeometry(
          wall.size[0],
          wall.size[1],
          wall.size[2],
        );
        const material = new THREE.MeshStandardMaterial({
          color: color('--grid-major'),
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(wall.position[0], wall.position[1], wall.position[2]);
        scene.add(mesh);
        const outline = new THREE.LineSegments(
          new THREE.EdgesGeometry(geometry),
          new THREE.LineBasicMaterial({ color: color('--grid-major') }),
        );
        outline.position.copy(mesh.position);
        scene.add(outline);
      }
    }
    const grid = new THREE.GridHelper(
      span * 3,
      40,
      color('--grid-major'),
      color('--grid'),
    );
    grid.position.set(target.x, -0.5, target.z);
    scene.add(grid);
    const axes = new THREE.AxesHelper(span * 0.15);
    scene.add(axes);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 2.4));
    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.copy(target).add(new THREE.Vector3(span, span * 2, span));
    scene.add(light);
    const render = () => renderer.render(scene, camera);
    renderRef.current = render;
    controls.addEventListener('change', render);
    const raycaster = new THREE.Raycaster();
    let down = { x: 0, y: 0 };
    const pointerDown = (event: PointerEvent) => {
      down = { x: event.clientX, y: event.clientY };
    };
    const pointerUp = (event: PointerEvent) => {
      if (
        event.button !== 0 ||
        Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5
      )
        return;
      const rect = renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(
        new THREE.Vector2(
          ((event.clientX - rect.left) / rect.width) * 2 - 1,
          (-(event.clientY - rect.top) / rect.height) * 2 + 1,
        ),
        camera,
      );
      const hit = raycaster.intersectObjects(meshes)[0];
      if (hit) selectRef.current(String(hit.object.userData.panelId));
    };
    const lost = () => reportDiagnostic('viewport.failed');
    renderer.domElement.addEventListener('webglcontextlost', lost);
    renderer.domElement.addEventListener('pointerdown', pointerDown);
    renderer.domElement.addEventListener('pointerup', pointerUp);
    const observer = new ResizeObserver(() => {
      const width = container.clientWidth,
        height = container.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      render();
    });
    observer.observe(container);
    render();
    return () => {
      observer.disconnect();
      controls.removeEventListener('change', render);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      renderer.domElement.removeEventListener('pointerdown', pointerDown);
      renderer.domElement.removeEventListener('pointerup', pointerUp);
      scene.traverse((object) => {
        if (
          object instanceof THREE.Mesh ||
          object instanceof THREE.LineSegments
        ) {
          object.geometry.dispose();
          (Array.isArray(object.material)
            ? object.material
            : [object.material]
          ).forEach((material) => material.dispose());
        }
      });
      edgesRef.current = new Map();
      renderRef.current = null;
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [panels, room, dark]);
  useEffect(() => {
    if (!host.current) return;
    const colors = getComputedStyle(host.current);
    for (const [id, material] of edgesRef.current) {
      material.color.set(
        colors
          .getPropertyValue(id === selected ? '--selection' : '--wood-edge')
          .trim(),
      );
    }
    renderRef.current?.();
  }, [selected, panels, room, dark]);
  return <div className="viewport" ref={host} />;
}
