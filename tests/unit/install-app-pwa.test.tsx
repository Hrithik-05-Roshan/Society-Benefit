import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import manifest from '@/app/manifest';
import { InstallAppButton } from '@/features/workspace-shell/InstallAppButton';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('PWA Manifest and InstallAppButton', () => {
  it('exposes a valid standalone manifest with icons and shortcuts', () => {
    const data = manifest();
    expect(data.short_name).toBe('CivicBridge');
    expect(data.start_url).toBe('/app');
    expect(data.display).toBe('standalone');
    expect(data.icons?.length).toBeGreaterThanOrEqual(2);
    expect(data.shortcuts?.length).toBe(2);
  });

  it('toggles mobile install and APK guidance when native prompt is unavailable', async () => {
    const user = userEvent.setup();
    render(<InstallAppButton />);

    const trigger = screen.getByRole('button', { name: /Get Mobile App \/ APK/i });
    await user.click(trigger);
    expect(screen.getByRole('region', { name: /Mobile App and APK installation guide/i })).toBeInTheDocument();
    expect(screen.getByText(/scripts\/build-apk\.ps1/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Close install instructions/i }));
    expect(screen.queryByRole('region', { name: /Mobile App and APK installation guide/i })).not.toBeInTheDocument();
  });

  it('handles native beforeinstallprompt acceptance and appinstalled event', async () => {
    const user = userEvent.setup();
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    const installEvent = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
    };
    installEvent.prompt = promptSpy;
    installEvent.userChoice = Promise.resolve({ outcome: 'accepted' });

    render(<InstallAppButton />);
    act(() => {
      window.dispatchEvent(installEvent);
    });
    expect(installEvent.defaultPrevented).toBe(true);

    const installBtn = await screen.findByRole('button', { name: /Install Mobile App/i });
    await user.click(installBtn);
    await waitFor(() => {
      expect(promptSpy).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByRole('button', { name: /Get Mobile App \/ APK/i })).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(screen.queryByRole('button', { name: /Mobile App/i })).not.toBeInTheDocument();
  });

  it('keeps prompt button visible when user dismisses install and registers sw.js safely in production', async () => {
    const user = userEvent.setup();
    vi.stubEnv('NODE_ENV', 'production');
    const registerSpy = vi.fn().mockRejectedValue(new Error('unsupported'));
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register: registerSpy },
    });

    const promptSpy = vi.fn().mockResolvedValue(undefined);
    const dismissEvent = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
    };
    dismissEvent.prompt = promptSpy;
    dismissEvent.userChoice = Promise.resolve({ outcome: 'dismissed' });

    render(<InstallAppButton />);
    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledWith('/sw.js', { scope: '/' });
    });

    act(() => {
      window.dispatchEvent(dismissEvent);
    });
    await user.click(await screen.findByRole('button', { name: /Install Mobile App/i }));
    await waitFor(() => {
      expect(promptSpy).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByRole('button', { name: /Install Mobile App/i })).toBeInTheDocument();
  });
});
