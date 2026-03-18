/**
 * Shared CSS string constants for pick-many image-based renderers.
 *
 * Canonical source: pick-many-body-image-renderer (red theme).
 * All consumers spread these into their styles array alongside
 * component-specific CSS.
 */

export const FALLBACK_CHIPS_CSS = `
  .fallback-section {
    width: 100%;
    max-width: 360px;
  }

  .fallback-label {
    font-size: 11px;
    font-weight: 600;
    color: #94a3b8;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 8px;
    padding: 0 2px;
  }

  .fallback-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    padding: 6px 14px;
    border-radius: 50px;
    border: 2px solid #e2e8f0;
    background: #f8fafc;
    color: #475569;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.18s ease;
    white-space: nowrap;
  }

  .chip:hover {
    border-color: #93c5fd;
    background: #eff6ff;
    color: #1d4ed8;
  }

  .chip.selected {
    border-color: #e53935;
    background: linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%);
    color: #b71c1c;
    font-weight: 600;
    box-shadow: 0 2px 8px rgba(229, 57, 53, 0.2);
  }

  .chip.disabled {
    opacity: 0.4;
    cursor: not-allowed;
    pointer-events: none;
  }
`;

export const SUMMARY_PANEL_CSS = `
  .selected-summary {
    width: 100%;
    max-width: 360px;
    background: #fff5f5;
    border: 1px solid #ffcdd2;
    border-radius: 10px;
    padding: 10px 12px;
  }

  .summary-header {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
  }

  .summary-icon {
    width: 14px;
    height: 14px;
    color: #e53935;
    flex-shrink: 0;
  }

  .summary-count {
    font-size: 11px;
    font-weight: 700;
    color: #c62828;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .summary-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .summary-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px 4px 10px;
    background: #e53935;
    color: white;
    font-size: 11px;
    font-weight: 600;
    border-radius: 20px;
    animation: chip-in 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  @keyframes chip-in {
    from { transform: scale(0.6); opacity: 0; }
    to   { transform: scale(1); opacity: 1; }
  }

  .summary-chip-remove {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 14px;
    height: 14px;
    background: rgba(255, 255, 255, 0.25);
    border: none;
    border-radius: 50%;
    cursor: pointer;
    padding: 0;
    color: white;
    transition: background 0.15s ease;
    flex-shrink: 0;
  }

  .summary-chip-remove:hover {
    background: rgba(255, 255, 255, 0.45);
  }

  .summary-chip-remove svg {
    width: 8px;
    height: 8px;
  }
`;

export const TOOLTIP_CSS = `
  .tooltip {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 6px 12px;
    background: rgba(15, 23, 42, 0.92);
    color: #f1f5f9;
    font-size: 12px;
    font-weight: 600;
    border-radius: 8px;
    white-space: nowrap;
    pointer-events: none;
    z-index: 20;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
    backdrop-filter: blur(8px);
    animation: tooltip-in 0.15s ease;
    transform: translateX(-50%) translateY(calc(-100% - 22px));
    letter-spacing: 0.3px;
  }

  .tooltip::after {
    content: '';
    position: absolute;
    bottom: -5px;
    left: 50%;
    transform: translateX(-50%);
    border: 5px solid transparent;
    border-bottom: none;
    border-top-color: rgba(15, 23, 42, 0.92);
  }

  .tooltip-check {
    width: 12px;
    height: 12px;
    color: #4ade80;
    flex-shrink: 0;
  }

  @keyframes tooltip-in {
    from { opacity: 0; transform: translateX(-50%) translateY(calc(-100% - 16px)); }
    to   { opacity: 1; transform: translateX(-50%) translateY(calc(-100% - 22px)); }
  }
`;

export const HOTSPOT_CSS = `
  .hotspot {
    position: absolute;
    width: 18px;
    height: 18px;
    transform: translate(-50%, -50%);
    border: 2px solid rgba(229, 57, 53, 0.7);
    border-radius: 50%;
    background: rgba(229, 57, 53, 0.3);
    cursor: pointer;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    transition:
      background 0.2s ease,
      border-color 0.2s ease,
      box-shadow 0.2s ease,
      width 0.2s ease,
      height 0.2s ease,
      transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
    outline: none;
    z-index: 2;
  }

  .hotspot::before {
    content: '';
    position: absolute;
    inset: -3px;
    border-radius: 50%;
    border: 1.5px solid rgba(229, 57, 53, 0.35);
    animation: idle-pulse 2s ease-in-out infinite;
  }

  @keyframes idle-pulse {
    0%, 100% { transform: scale(1); opacity: 0.6; }
    50%      { transform: scale(1.3); opacity: 0; }
  }

  .hotspot:hover {
    width: 26px;
    height: 26px;
    background: rgba(229, 57, 53, 0.45);
    border-color: rgba(220, 50, 50, 0.9);
    box-shadow:
      0 0 0 3px rgba(229, 57, 53, 0.15),
      0 3px 12px rgba(229, 57, 53, 0.3);
    z-index: 5;
  }

  .hotspot:hover::before {
    animation: none;
    opacity: 0;
  }

  .hotspot:focus-visible {
    box-shadow:
      0 0 0 2px white,
      0 0 0 4px #e53935;
  }

  .hotspot.selected {
    width: 24px;
    height: 24px;
    background: rgba(229, 57, 53, 0.75);
    border-color: #c62828;
    box-shadow:
      0 0 0 3px rgba(229, 57, 53, 0.2),
      0 3px 10px rgba(198, 40, 40, 0.4);
    animation: hotspot-pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  .hotspot.selected::before {
    border-color: rgba(255, 255, 255, 0.5);
    animation: ripple 1.8s ease-out infinite;
  }

  .hotspot.selected:hover {
    width: 28px;
    height: 28px;
    background: rgba(229, 57, 53, 0.85);
    border-color: #b71c1c;
    box-shadow:
      0 0 0 4px rgba(229, 57, 53, 0.15),
      0 5px 16px rgba(198, 40, 40, 0.5);
  }

  .hotspot-check {
    width: 12px;
    height: 12px;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
  }

  .hotspot.disabled {
    opacity: 0.3;
    cursor: not-allowed;
    pointer-events: none;
  }

  .hotspot.disabled::before {
    animation: none;
  }

  @keyframes hotspot-pop {
    0%   { transform: translate(-50%, -50%) scale(1); }
    40%  { transform: translate(-50%, -50%) scale(1.3); }
    70%  { transform: translate(-50%, -50%) scale(0.95); }
    100% { transform: translate(-50%, -50%) scale(1); }
  }

  @keyframes ripple {
    0%   { transform: scale(1); opacity: 1; }
    100% { transform: scale(1.8); opacity: 0; }
  }
`;

export const REDUCED_MOTION_HOTSPOT_CSS = `
  @media (prefers-reduced-motion: reduce) {

    .hotspot {
      transition-duration: 0.1s;
    }

    .hotspot::before,
    .hotspot.selected,
    .hotspot.selected::before {
      animation: none;
    }

    .tooltip {
      animation: none;
    }

    .summary-chip {
      animation: none;
    }
  }
`;
