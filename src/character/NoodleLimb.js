/**
 * NoodleLimb.js
 * 3-point analytical CatmullRomCurve3 + TubeGeometry limb with endcaps & prop anchor.
 * Supports two bend modes (soft 'C' relaxed, sharp 'V' prop grip), comedic stretch,
 * and either high-contrast charcoal (#1A1614) or skin-matched + inverted-hull outline.
 */

import * as THREE from 'three';
import { INK_COLOR, LIMB_CHARCOAL_COLOR } from './SkinPalette.js';

export class NoodleLimb {
  constructor(options = {}) {
    this.radius = options.radius ?? 0.042;
    this.tubularSegments = options.tubularSegments ?? 18;
    this.radialSegments = options.radialSegments ?? 8;
    this.bendMode = options.bendMode ?? 'C'; // 'C' or 'V'
    this.useOutline = options.useOutline ?? false;

    this.group = new THREE.Group();
    this.group.name = options.name || 'NoodleLimb';

    this.p0 = (options.p0 || new THREE.Vector3(0, 0, 0)).clone();
    this.p2 = (options.p2 || new THREE.Vector3(0, -0.5, 0)).clone();
    this.poleOffset = (options.poleOffset || new THREE.Vector3(0.15, 0, 0.1)).clone();
    this._p1 = new THREE.Vector3();

    this.material = new THREE.MeshStandardMaterial({
      color: options.color ?? LIMB_CHARCOAL_COLOR,
      roughness: 0.85,
      metalness: 0.0,
    });

    this.outlineMaterial = new THREE.MeshBasicMaterial({
      color: INK_COLOR,
      side: THREE.BackSide,
    });

    const initialGeo = this._buildTubeGeometry(this.radius);
    this.tubeMesh = new THREE.Mesh(initialGeo, this.material);
    this.tubeMesh.castShadow = true;
    this.tubeMesh.receiveShadow = true;
    this.group.add(this.tubeMesh);

    const outlineGeo = this._buildTubeGeometry(this.radius * 1.32);
    this.outlineMesh = new THREE.Mesh(outlineGeo, this.outlineMaterial);
    this.outlineMesh.visible = this.useOutline;
    this.group.add(this.outlineMesh);

    // Endcap sphere at P2 (hand / foot)
    const capGeo = new THREE.SphereGeometry(this.radius * 1.18, 10, 10);
    this.endCap = new THREE.Mesh(capGeo, this.material);
    this.endCap.castShadow = true;
    this.group.add(this.endCap);

    this.endCapOutline = new THREE.Mesh(
      new THREE.SphereGeometry(this.radius * 1.48, 10, 10),
      this.outlineMaterial
    );
    this.endCapOutline.visible = this.useOutline;
    this.group.add(this.endCapOutline);

    // Prop socket sits at P2 and aligns loosely along forearm direction
    this.propSocket = new THREE.Group();
    this.propSocket.name = `${this.group.name}_PropSocket`;
    this.group.add(this.propSocket);

    this._lastHash = '';
    this.rebuild(true);
  }

  setStyle({ color, useOutline }) {
    if (color !== undefined) {
      this.material.color.setHex(color);
    }
    if (useOutline !== undefined) {
      this.useOutline = useOutline;
      this.outlineMesh.visible = useOutline;
      this.endCapOutline.visible = useOutline;
    }
  }

  setPoints(p0, p2, poleOffset = null, bendMode = null) {
    if (p0) this.p0.copy(p0);
    if (p2) this.p2.copy(p2);
    if (poleOffset) this.poleOffset.copy(poleOffset);
    if (bendMode) this.bendMode = bendMode;
    this.rebuild(false);
  }

  _computeMidPoint() {
    this._p1.addVectors(this.p0, this.p2).multiplyScalar(0.5);
    const mult = this.bendMode === 'V' ? 1.35 : 0.85;
    this._p1.addScaledVector(this.poleOffset, mult);
    return this._p1;
  }

  _buildTubeGeometry(rad) {
    const p1 = this._computeMidPoint();
    // Guard against degenerate curve
    const p2Safe = this.p2.clone();
    if (this.p0.distanceToSquared(p2Safe) < 1e-6) {
      p2Safe.y -= 0.05;
    }
    const curveType = this.bendMode === 'V' ? 'chordal' : 'centripetal';
    const curve = new THREE.CatmullRomCurve3(
      [this.p0.clone(), p1.clone(), p2Safe],
      false,
      curveType,
      this.bendMode === 'V' ? 0.2 : 0.55
    );
    return new THREE.TubeGeometry(curve, this.tubularSegments, rad, this.radialSegments, false);
  }

  rebuild(force = false) {
    const hash = [
      this.p0.x.toFixed(3), this.p0.y.toFixed(3), this.p0.z.toFixed(3),
      this.p2.x.toFixed(3), this.p2.y.toFixed(3), this.p2.z.toFixed(3),
      this.poleOffset.x.toFixed(3), this.poleOffset.y.toFixed(3), this.poleOffset.z.toFixed(3),
      this.bendMode,
    ].join('|');

    if (!force && hash === this._lastHash) return;
    this._lastHash = hash;

    const newGeo = this._buildTubeGeometry(this.radius);
    this.tubeMesh.geometry.dispose();
    this.tubeMesh.geometry = newGeo;

    if (this.useOutline) {
      const newOutGeo = this._buildTubeGeometry(this.radius * 1.32);
      this.outlineMesh.geometry.dispose();
      this.outlineMesh.geometry = newOutGeo;
    }

    this.endCap.position.copy(this.p2);
    this.endCapOutline.position.copy(this.p2);
    this.propSocket.position.copy(this.p2);

    // Point prop socket loosely along P1 -> P2 direction
    const dir = new THREE.Vector3().subVectors(this.p2, this._p1);
    if (dir.lengthSq() > 1e-5) {
      const q = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, -1, 0),
        dir.normalize()
      );
      this.propSocket.quaternion.copy(q);
    }
  }

  dispose() {
    this.tubeMesh.geometry.dispose();
    this.outlineMesh.geometry.dispose();
    this.endCap.geometry.dispose();
    this.endCapOutline.geometry.dispose();
    this.material.dispose();
    this.outlineMaterial.dispose();
  }
}
