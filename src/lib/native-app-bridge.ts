'use client';

/**
 * Native Android & Web App Bridge
 * Manages device permissions for Camera and Notifications seamlessly
 * Works across Native Capacitor APK and Web Browser
 */

export interface NativePermissionStatus {
  camera: 'granted' | 'denied' | 'prompt' | 'unavailable';
  notifications: 'granted' | 'denied' | 'prompt' | 'unavailable';
}

export async function isNativeApp(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const { Capacitor } = await import('@capacitor/core');
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Prompt & Request Camera Permission
 */
export async function requestCameraPermission(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      const { Camera } = await import('@capacitor/camera');
      const status = await Camera.requestPermissions({ permissions: ['camera'] });
      return status.camera === 'granted';
    } else if (navigator?.mediaDevices?.getUserMedia) {
      // Web fallback
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach(track => track.stop());
        return true;
      } catch {
        return false;
      }
    }
  } catch (err) {
    console.warn('Camera permission request error:', err);
  }
  return false;
}

/**
 * Prompt & Request Notification Permission
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const status = await LocalNotifications.requestPermissions();
      return status.display === 'granted';
    } else if ('Notification' in window) {
      const result = await Notification.requestPermission();
      return result === 'granted';
    }
  } catch (err) {
    console.warn('Notification permission request error:', err);
  }
  return false;
}

/**
 * Check Current Permissions Status
 */
export async function checkPermissionsStatus(): Promise<NativePermissionStatus> {
  const result: NativePermissionStatus = {
    camera: 'prompt',
    notifications: 'prompt',
  };

  if (typeof window === 'undefined') return result;

  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      try {
        const { Camera } = await import('@capacitor/camera');
        const camStatus = await Camera.checkPermissions();
        result.camera = camStatus.camera as any;
      } catch {
        result.camera = 'unavailable';
      }

      try {
        const { LocalNotifications } = await import('@capacitor/local-notifications');
        const notifStatus = await LocalNotifications.checkPermissions();
        result.notifications = notifStatus.display as any;
      } catch {
        result.notifications = 'unavailable';
      }
    } else {
      // Browser permissions
      if ('Notification' in window) {
        result.notifications = Notification.permission === 'granted' ? 'granted' : Notification.permission === 'denied' ? 'denied' : 'prompt';
      }
    }
  } catch (err) {
    console.warn('Error checking permissions:', err);
  }

  return result;
}

/**
 * Trigger Native or Web Local Notification on Task Completion
 */
export async function notifyUserTaskComplete(title: string, body: string, notificationId = Math.floor(Math.random() * 100000)) {
  if (typeof window === 'undefined') return;

  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        const req = await LocalNotifications.requestPermissions();
        if (req.display !== 'granted') return;
      }

      await LocalNotifications.schedule({
        notifications: [
          {
            title,
            body,
            id: notificationId,
            schedule: { at: new Date(Date.now() + 200) },
            smallIcon: 'ic_stat_name',
            iconColor: '#6246EA',
            sound: undefined,
            attachments: undefined,
            actionTypeId: '',
            extra: null,
          },
        ],
      });
    } else if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/icon.svg' });
    }
  } catch (err) {
    console.warn('Failed to send local notification:', err);
  }
}
