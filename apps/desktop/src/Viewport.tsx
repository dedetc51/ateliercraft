import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Panel } from './types';

export function Viewport({
  panel,
  selected,
  onSelect,
  dark,
}: {
  panel: Panel;
  selected: boolean;
  onSelect: () => void;
  dark: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const selectRef = useRef(onSelect);
  const edgeMaterialRef = useRef<THREE.LineBasicMaterial | null>(null);
  const renderRef = useRef<(() => void) | null>(null);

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
      const message = document.createElement('div');
      message.className = 'viewport-error';
      message.setAttribute('role', 'alert');
      message.textContent =
        'WebGL indisponible. Les dimensions restent accessibles dans l’inspecteur.';
      container.appendChild(message);
      return () => message.remove();
    }
    const scene = new THREE.Scene();
    const colors = getComputedStyle(container);
    scene.background = new THREE.Color(
      colors.getPropertyValue('--scene').trim(),
    );
    const camera = new THREE.PerspectiveCamera(38, 1, 1, 500000);
    // Scene units: mm. These values never feed back into manufacturing dimensions.
    const l = panel.length_um / 1000,
      w = panel.width_um / 1000,
      t = panel.thickness_um / 1000;
    const span = Math.max(l, w, t, 300);
    camera.position.set(span * 1.35, span * 1.15, span * 1.55);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute(
      'aria-label',
      'Vue 3D du panneau. Glisser pour tourner, molette pour zoomer, clic droit pour déplacer.',
    );
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, t / 2, 0);
    controls.minDistance = span * 0.1;
    controls.maxDistance = span * 10;
    controls.update();
    const geometry = new THREE.BoxGeometry(l, t, w);
    const material = new THREE.MeshStandardMaterial({
      color: colors.getPropertyValue('--wood').trim(),
      roughness: 0.85,
      metalness: 0,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = t / 2;
    scene.add(mesh);
    const edgesGeometry = new THREE.EdgesGeometry(geometry);
    const edgeMaterial = new THREE.LineBasicMaterial({
      color: colors.getPropertyValue('--wood-edge').trim(),
    });
    edgeMaterialRef.current = edgeMaterial;
    const edges = new THREE.LineSegments(edgesGeometry, edgeMaterial);
    edges.position.copy(mesh.position);
    scene.add(edges);
    const grid = new THREE.GridHelper(
      span * 3,
      30,
      colors.getPropertyValue('--grid-major').trim(),
      colors.getPropertyValue('--grid').trim(),
    );
    grid.position.y = -0.5;
    scene.add(grid);
    const axes = new THREE.AxesHelper(span * 0.22);
    axes.position.set(-span * 1.1, 0, -span * 1.1);
    scene.add(axes);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 2.4));
    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(span, span * 2, span);
    scene.add(light);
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
      if (raycaster.intersectObject(mesh).length) selectRef.current();
    };
    renderer.domElement.addEventListener('pointerdown', pointerDown);
    renderer.domElement.addEventListener('pointerup', pointerUp);
    const render = () => renderer.render(scene, camera);
    renderRef.current = render;
    controls.addEventListener('change', render);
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
      renderer.domElement.removeEventListener('pointerdown', pointerDown);
      renderer.domElement.removeEventListener('pointerup', pointerUp);
      geometry.dispose();
      material.dispose();
      edgesGeometry.dispose();
      edgeMaterial.dispose();
      grid.geometry.dispose();
      (Array.isArray(grid.material) ? grid.material : [grid.material]).forEach(
        (m) => m.dispose(),
      );
      axes.geometry.dispose();
      (Array.isArray(axes.material) ? axes.material : [axes.material]).forEach(
        (m) => m.dispose(),
      );
      edgeMaterialRef.current = null;
      renderRef.current = null;
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [panel, dark]);
  useEffect(() => {
    if (!host.current || !edgeMaterialRef.current) return;
    edgeMaterialRef.current.color.set(
      getComputedStyle(host.current)
        .getPropertyValue(selected ? '--selection' : '--wood-edge')
        .trim(),
    );
    renderRef.current?.();
  }, [selected, panel, dark]);
  return <div className="viewport" ref={host}></div>;
}
