import { beforeEach, describe, expect, it } from 'vitest';
import {
  DARK_TACTICAL_MAP_STYLES,
  buildGoogleMapsWalkingUrl,
  getTacticalMapStyles,
  getThemeAccentHex,
  hasGoogleMapsAuthFailed,
  loadGoogleMapsApiWithStatus,
  markGoogleMapsAuthFailure,
  resetGoogleMapsLoader,
} from '../utils/googleMapsLoader';

describe('Google Maps Loader & Tactical Map Helpers', () => {
  beforeEach(() => {
    resetGoogleMapsLoader();
  });

  it('maps each app theme to its corresponding tactical accent hex', () => {
    expect(getThemeAccentHex('Tactical Cyan')).toBe('#2DD4BF');
    expect(getThemeAccentHex('Amber Noir')).toBe('#FBBF24');
    expect(getThemeAccentHex('Emerald Recon')).toBe('#34D399');
    expect(getThemeAccentHex('Crimson Pulse')).toBe('#FB7185');
  });

  it('generates dark tactical map styles that hide commercial POI clutter', () => {
    const poiBusinessRule = DARK_TACTICAL_MAP_STYLES.find(
      (rule) => rule.featureType === 'poi.business'
    );
    expect(poiBusinessRule).toBeDefined();
    expect(poiBusinessRule?.stylers).toContainEqual({ visibility: 'off' });

    const themedStyles = getTacticalMapStyles('Amber Noir');
    expect(themedStyles.length).toBeGreaterThan(DARK_TACTICAL_MAP_STYLES.length);
    const highwayStroke = themedStyles.find(
      (rule) =>
        rule.featureType === 'road.highway' && rule.elementType === 'geometry.stroke'
    );
    expect(highwayStroke?.stylers).toContainEqual({ color: '#FBBF24' });
  });

  it('builds valid Google Maps walking directions URLs with and without origin', () => {
    const destOnly = buildGoogleMapsWalkingUrl({ lat: 53.4767, lng: -2.236 });
    expect(destOnly).toContain('https://www.google.com/maps/dir/?');
    expect(destOnly).toContain('destination=53.476700%2C-2.236000');
    expect(destOnly).toContain('travelmode=walking');
    expect(destOnly).not.toContain('origin=');

    const withOrigin = buildGoogleMapsWalkingUrl(
      { lat: 53.4767, lng: -2.236 },
      { lat: 53.4774, lng: -2.2314 }
    );
    expect(withOrigin).toContain('origin=53.477400%2C-2.231400');
    expect(withOrigin).toContain('destination=53.476700%2C-2.236000');
  });

  it('persists auth failure state across retries until explicitly reset', async () => {
    expect(hasGoogleMapsAuthFailed()).toBe(false);
    markGoogleMapsAuthFailure();
    expect(hasGoogleMapsAuthFailed()).toBe(true);

    // In node test environment window is undefined; verify reset clears flag cleanly
    resetGoogleMapsLoader();
    expect(hasGoogleMapsAuthFailed()).toBe(false);

    const result = await loadGoogleMapsApiWithStatus();
    expect(result.status).toBe('error');
  });
});
