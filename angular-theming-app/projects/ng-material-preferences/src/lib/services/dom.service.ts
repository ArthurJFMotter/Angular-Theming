import { Injectable, Inject, Optional, DOCUMENT } from '@angular/core';
import { CvdMode } from '../models/preferences.types';
import {
  CVD_FILTERS_SVG,
  TYPOGRAPHY_ROLES,
  SHAPE_ROLES,
} from '../models/design-tokens.constants';
import {
  FONT_LOADER_STRATEGY,
  FontLoaderStrategy,
} from './preferences/font-loader.strategy';

/**
 * DOM Service
 *
 * V1 ARCHITECTURAL CONSTRAINT (Global Mutation):
 * This service explicitly mutates `document.documentElement` and `document.body`.
 * It injects SVG filters, <style> tags (for motion control), and CSS Custom Properties
 * at the root level. Because of this, it only supports ONE instance per page.
 */
@Injectable({ providedIn: 'root' })
export class DomService {
  private fovOverlay: HTMLDivElement | null = null;
  private mouseMoveHandler = (e: MouseEvent) =>
    this.updateFovPosition(e.clientX, e.clientY);

  constructor(
    @Inject(DOCUMENT) private document: Document,
    @Optional()
    @Inject(FONT_LOADER_STRATEGY)
    private fontLoader: FontLoaderStrategy | null,
  ) {}

  applyAccessibilityFilters(
    cvd: string,
    cvdSeverity: number,
    cvdIntent: string,
    screen: string,
    screenIntensity: number,
  ): void {
    const root = this.document.documentElement;
    let filterCss = '';
    let useFov = false;

    this.ensureAccessibilitySvgExists();

    if (cvd !== 'none' && cvdSeverity > 0) {
      this.updateDynamicCvdSvg(cvd, cvdSeverity, cvdIntent);
      filterCss += 'url(#dynamic-cvd-filter) ';
    }

    if (screen !== 'none' && screenIntensity > 0) {
      const s = screenIntensity / 100;

      if (screen === 'astigmatism') {
        this.updateDynamicAstigmatismSvg(s);
        filterCss += 'url(#dynamic-astigmatism-filter) ';
      } else if (screen === 'blur') {
        filterCss += `blur(${s * 2.5}px) contrast(${1 - s * 0.15}) `;
      } else if (screen === 'glare') {
        filterCss += `contrast(${1 - s * 0.45}) brightness(${1 + s * 0.35}) sepia(${s * 0.2}) `;
      } else if (screen === 'nightshift') {
        filterCss += `sepia(${s * 0.4}) hue-rotate(${-s * 20}deg) contrast(${1 - s * 0.05}) brightness(${1 - s * 0.1}) `;
      } else if (screen === 'macular' || screen === 'glaucoma') {
        useFov = true;
        this.applyFovOverlay(screen, s);
      }
    }

    // Clean up the FOV overlay if a different filter was selected
    if (!useFov) {
      this.removeFovOverlay();
    }

    root.style.filter = filterCss.trim();
  }

  // --- SVG INJECTION & MATH ---
  private ensureAccessibilitySvgExists(): void {
    const svgId = 'accessibility-svg-filters';

    if (!this.document.getElementById(svgId)) {
      const newSvg = this.document.createElementNS(
        'http://www.w3.org/2000/svg',
        'svg',
      );
      newSvg.id = svgId;
      newSvg.setAttribute('style', 'display: none; width: 0; height: 0;');

      // We declare BOTH the CVD filter and the Astigmatism filter here.
      // For astigmatism, we use a High-Pass filter (feColorMatrix) to extract ONLY the bright pixels,
      // then we apply a directional blur (feGaussianBlur), and screen it back over the original image (feBlend).
      newSvg.innerHTML = `
        <defs>
          <filter id="dynamic-cvd-filter">
            <feColorMatrix id="dynamic-cvd-matrix" type="matrix" values="" />
          </filter>
          
          <filter id="dynamic-astigmatism-filter" x="-50%" y="-50%" width="200%" height="200%">
            <!-- Isolate the bright pixels (e.g. white text) -->
            <feColorMatrix in="SourceGraphic" type="matrix" values="
              2 0 0 0 -1  
              0 2 0 0 -1  
              0 0 2 0 -1  
              0 0 0 1 0" result="highlights" />
            <!-- Apply the astigmatic directional smear -->
            <feGaussianBlur id="astigmatism-blur" in="highlights" stdDeviation="0 0" result="smeared" />
            <!-- Blend the glowing smear back over the original UI -->
            <feBlend mode="screen" in="smeared" in2="SourceGraphic" />
          </filter>
        </defs>
      `;
      this.document.body.appendChild(newSvg);
    }
  }

  private updateDynamicAstigmatismSvg(severity: number): void {
    const blurEl = this.document.getElementById('astigmatism-blur');
    if (!blurEl) return;

    // Astigmatism often creates a vertical/diagonal streak.
    // We increase the vertical blur dramatically based on the slider severity.
    const blurX = severity * 2;
    const blurY = severity * 16;

    blurEl.setAttribute('stdDeviation', `${blurX} ${blurY}`);
  }

  private updateDynamicCvdSvg(
    mode: string,
    severity: number,
    intent: string,
  ): void {
    const matrixEl = this.document.getElementById('dynamic-cvd-matrix');
    if (!matrixEl) return;

    const simMatrices: Record<string, number[]> = {
      protanopia: [
        0.567, 0.433, 0, 0, 0, 0.558, 0.442, 0, 0, 0, 0, 0.242, 0.758, 0, 0, 0,
        0, 0, 1, 0,
      ],
      deuteranopia: [
        0.625, 0.375, 0, 0, 0, 0.7, 0.3, 0, 0, 0, 0, 0.3, 0.7, 0, 0, 0, 0, 0, 1,
        0,
      ],
      tritanopia: [
        0.95, 0.05, 0, 0, 0, 0, 0.433, 0.567, 0, 0, 0, 0.475, 0.525, 0, 0, 0, 0,
        0, 1, 0,
      ],
      achromatopsia: [
        0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0.299, 0.587,
        0.114, 0, 0, 0, 0, 0, 1, 0,
      ],
    };

    const compMatrices: Record<string, number[]> = {
      protanopia: [
        1, 0, 0, 0, 0, 0.303, 0.697, 0, 0, 0, 0.303, -0.303, 1, 0, 0, 0, 0, 0,
        1, 0,
      ],
      deuteranopia: [
        0.51, 0.49, 0, 0, 0, 0, 1, 0, 0, 0, -0.49, 0.49, 1, 0, 0, 0, 0, 0, 1, 0,
      ],
      tritanopia: [
        1, -0.332, 0.332, 0, 0, 0, 0.668, 0.332, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0,
        1, 0,
      ],
      achromatopsia: simMatrices['achromatopsia'],
    };

    const targetMap = intent === 'compensate' ? compMatrices : simMatrices;
    const target = targetMap[mode] || targetMap['achromatopsia'];

    const identity = [
      1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0,
    ];

    const s = severity / 100;
    const values = identity
      .map((idVal, i) => idVal * (1 - s) + target[i] * s)
      .join(' ');

    matrixEl.setAttribute('values', values);
  }

  // --- FIELD OF VISION OVERLAYS ---
  private applyFovOverlay(
    type: 'macular' | 'glaucoma',
    severity: number,
  ): void {
    if (!this.fovOverlay) {
      this.fovOverlay = this.document.createElement('div');
      this.fovOverlay.id = 'fov-overlay';
      this.fovOverlay.style.position = 'fixed';
      this.fovOverlay.style.top = '0';
      this.fovOverlay.style.left = '0';
      this.fovOverlay.style.width = '100vw';
      this.fovOverlay.style.height = '100vh';
      this.fovOverlay.style.pointerEvents = 'none';
      this.fovOverlay.style.zIndex = '999999';
      this.document.body.appendChild(this.fovOverlay);

      // Default to center of screen initially
      this.fovOverlay.style.setProperty('--fov-x', '50vw');
      this.fovOverlay.style.setProperty('--fov-y', '50vh');

      this.document.addEventListener('mousemove', this.mouseMoveHandler, {
        passive: true,
      });
    }

    // Generate dynamic CSS gradients to create the "scotoma" (blind spot)
    let bg = '';
    if (type === 'glaucoma') {
      // Tunnel vision: Transparent center, dark edges. High severity = tiny tunnel.
      const clearRadius = 50 + (1 - severity) * 400; // 50px at worst, 450px at mildest
      bg = `radial-gradient(circle at var(--fov-x) var(--fov-y), transparent ${clearRadius}px, rgba(0,0,0,0.95) ${clearRadius + 150}px)`;
    } else {
      // Macular: Dark center, transparent edges. High severity = giant blind spot.
      const blockedRadius = 30 + severity * 120; // 150px at worst, 30px at mildest
      bg = `radial-gradient(circle at var(--fov-x) var(--fov-y), rgba(0,0,0,0.95) ${blockedRadius}px, transparent ${blockedRadius + 100}px)`;
    }

    this.fovOverlay.style.background = bg;
  }

  private updateFovPosition(x: number, y: number): void {
    if (this.fovOverlay) {
      this.fovOverlay.style.setProperty('--fov-x', `${x}px`);
      this.fovOverlay.style.setProperty('--fov-y', `${y}px`);
    }
  }

  private removeFovOverlay(): void {
    if (this.fovOverlay) {
      this.document.removeEventListener('mousemove', this.mouseMoveHandler);
      this.fovOverlay.remove();
      this.fovOverlay = null;
    }
  }

  // --- Typography Helper ---
  applyTypography(
    headingFamily: string,
    bodyFamily: string,
    scale: number,
  ): void {
    // 1. Delegate to the injected Strategy (if provided)
    if (this.fontLoader) {
      this.fontLoader.loadFont(headingFamily, this.document);
      if (headingFamily !== bodyFamily) {
        this.fontLoader.loadFont(bodyFamily, this.document);
      }
    }

    const root = this.document.documentElement;

    for (const role of TYPOGRAPHY_ROLES) {
      const isHeading =
        role.name.includes('display') ||
        role.name.includes('headline') ||
        role.name.includes('title');
      const family = isHeading ? headingFamily : bodyFamily;

      root.style.setProperty(`--mat-sys-${role.name}-font`, family);
      root.style.setProperty(
        `--mat-sys-${role.name}-size`,
        `calc(${role.size}px * ${scale})`,
      );
      root.style.setProperty(
        `--mat-sys-${role.name}-line-height`,
        `calc(${role.lh}px * ${scale})`,
      );
    }

    this.document.body.style.fontFamily = bodyFamily;
    root.style.fontSize = `${scale * 100}%`;
  }

  // --- Shape Helpers ---
  applyShape(scale: number): void {
    const root = this.document.documentElement;
    for (const role of SHAPE_ROLES) {
      root.style.setProperty(
        `--mat-sys-corner-${role.name}`,
        `calc(${role.size}px * ${scale})`,
      );
    }
  }

  /**
   * Dev-mode guard. In 'shaped' mode Chromium ignores ::-webkit-scrollbar wherever the
   * standard scrollbar-color / scrollbar-width properties are set, so warn if any are.
   */
  assertShapedScrollbars(): void {
    const view = this.document.defaultView;
    if (!view) return;

    const run = () => {
      if (!view.CSS?.supports?.('selector(::-webkit-scrollbar)')) return; // Firefox: n/a
      const root = this.document.documentElement;
      const mode = view
        .getComputedStyle(root)
        .getPropertyValue('--theme-scrollbar-mode')
        .trim();
      if (mode !== 'shaped') return;

      const offenders = [root, this.document.body].filter((el) => {
        const s = view.getComputedStyle(el);
        return (
          s.getPropertyValue('scrollbar-color') !== 'auto' ||
          s.getPropertyValue('scrollbar-width') !== 'auto'
        );
      });
      if (offenders.length) {
        console.warn(
          '[ng-material-preferences] Shaped scrollbars are enabled, but scrollbar-color or ' +
            'scrollbar-width is set on <html>/<body>, so Chromium ignores the shaped styles. ' +
            'Check for a second setup-theming() include or your own scrollbar rules.',
        );
      }
    };

    // Global stylesheets may still be loading at bootstrap.
    if (this.document.readyState === 'complete') run();
    else view.addEventListener('load', run, { once: true });
  }

  // --- Motion Helper ---
  applyMotion(scale: number): void {
    // 1. Clean up the old CSS hammer if it still exists in the DOM
    const styleId = 'theme-motion-override';
    const styleEl = this.document.getElementById(styleId);
    if (styleEl) styleEl.remove();

    // 2. We expose the scale as a custom property.
    // Native Material Ripples are handled perfectly by MAT_RIPPLE_GLOBAL_OPTIONS in the provider.
    // Consumers can use this CSS variable for their own custom component animations:
    // e.g., `transition: all calc(0.3s * var(--theme-motion-scale)) ease;`
    this.document.documentElement.style.setProperty(
      '--theme-motion-scale',
      scale.toString(),
    );
  }

  // --- Other Helpers ---
  applyTokens<T extends object>(tokens: T): void {
    const root = this.document.documentElement;

    for (const [token, value] of Object.entries(tokens)) {
      if (value) root.style.setProperty(`--mat-sys-${token}`, value as string);
    }
  }

  setAttribute(name: string, value: string): void {
    this.document.documentElement.setAttribute(name, value);
  }

  removeAttribute(name: string): void {
    this.document.documentElement.removeAttribute(name);
  }

  setColorScheme(scheme: 'light' | 'dark'): void {
    this.document.documentElement.style.colorScheme = scheme;
  }
}
