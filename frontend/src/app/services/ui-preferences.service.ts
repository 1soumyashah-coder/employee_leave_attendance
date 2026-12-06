import { Injectable, signal } from '@angular/core';

export interface UiPreferences {
  sidebarCollapsedByDefault: boolean;
  defaultPageSize: number;
  dateFormat: 'mediumDate' | 'shortDate' | 'iso';
  theme: 'light' | 'dark';
  accentColor: string;
}

export const ACCENT_PRESETS = [
  { label: 'Deep Navy', hex: '#163a6b' },
  { label: 'Forest', hex: '#1d7347' },
  { label: 'Ocean', hex: '#1f4fa8' },
  { label: 'Teal', hex: '#0f766e' },
] as const;

const DEFAULT_PREFERENCES: UiPreferences = {
  sidebarCollapsedByDefault: false,
  defaultPageSize: 10,
  dateFormat: 'mediumDate',
  theme: 'light',
  accentColor: '#163a6b',
};

const STORAGE_KEY = 'hrms_ui_preferences';

@Injectable({ providedIn: 'root' })
export class UiPreferencesService {
  readonly preferences = signal<UiPreferences>(this.loadPreferences());

  update(partial: Partial<UiPreferences>): void {
    const next = { ...this.preferences(), ...partial };
    this.preferences.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors for optional UI preferences
    }
  }

  toggleTheme(): void {
    const current = this.preferences().theme;
    this.update({ theme: current === 'dark' ? 'light' : 'dark' });
  }

  reset(): void {
    this.preferences.set({ ...DEFAULT_PREFERENCES });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  private loadPreferences(): UiPreferences {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_PREFERENCES };
      }
      const parsed = JSON.parse(raw) as Partial<UiPreferences>;
      return {
        sidebarCollapsedByDefault: Boolean(parsed.sidebarCollapsedByDefault),
        defaultPageSize:
          typeof parsed.defaultPageSize === 'number' && parsed.defaultPageSize > 0
            ? parsed.defaultPageSize
            : DEFAULT_PREFERENCES.defaultPageSize,
        dateFormat:
          parsed.dateFormat === 'shortDate' || parsed.dateFormat === 'iso'
            ? parsed.dateFormat
            : 'mediumDate',
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
        accentColor:
          typeof parsed.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.accentColor)
            ? parsed.accentColor
            : DEFAULT_PREFERENCES.accentColor,
      };
    } catch {
      return { ...DEFAULT_PREFERENCES };
    }
  }
}
