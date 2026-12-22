import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PublishedAuditRecord } from '../types/agribusiness';

interface UseStudentNotificationsResult {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  enabled: boolean;
  notice: string | null;
  unreadCount: number;
  newAuditAlert: PublishedAuditRecord | null;
  enableNotifications: () => Promise<void>;
  disableNotifications: () => void;
  dismissAlert: () => void;
  markAuditSeen: (auditId: string) => void;
  markAllSeen: () => void;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

async function dispatchBrowserNotification(title: string, body: string): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: 'agriprof-audit-ready',
        });
        return;
      }
    }
  } catch {
    // Fallback to Notification constructor below
  }

  try {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
    });
  } catch {
    // Browser blocked constructor notification
  }
}

export function useStudentNotifications(
  userUid: string,
  publishedAudits: PublishedAuditRecord[]
): UseStudentNotificationsResult {
  const enabledKey = `agriprof:notif-enabled:${userUid}`;
  const seenKey = `agriprof:seen-audits:${userUid}`;

  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    supported ? Notification.permission : 'unsupported'
  );
  const [enabled, setEnabled] = useState<boolean>(() =>
    safeReadJson<boolean>(enabledKey, false)
  );
  const [seenIds, setSeenIds] = useState<string[]>(() =>
    safeReadJson<string[]>(seenKey, [])
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [newAuditAlert, setNewAuditAlert] = useState<PublishedAuditRecord | null>(null);

  const initializedRef = useRef(false);
  const knownIdsRef = useRef<Set<string>>(new Set());

  // Re-sync local preferences when userUid changes
  useEffect(() => {
    setEnabled(safeReadJson<boolean>(enabledKey, false));
    setSeenIds(safeReadJson<string[]>(seenKey, []));
    initializedRef.current = false;
    knownIdsRef.current = new Set();
    setNewAuditAlert(null);
  }, [enabledKey, seenKey]);

  const unreadCount = useMemo(() => {
    const seenSet = new Set(seenIds);
    return publishedAudits.filter((a) => !seenSet.has(a.id)).length;
  }, [publishedAudits, seenIds]);

  // Trigger in-app banner and optional browser notification when a new audit arrives live
  useEffect(() => {
    const currentIds = new Set(publishedAudits.map((a) => a.id));

    if (!initializedRef.current) {
      // On first load, remember existing audits without spamming alerts
      if (publishedAudits.length > 0) {
        knownIdsRef.current = currentIds;
        initializedRef.current = true;
      } else {
        // Empty initial state — still mark ready so first published audit triggers alert
        initializedRef.current = true;
      }
      return;
    }

    const newlyArrived = publishedAudits.filter((a) => !knownIdsRef.current.has(a.id));
    knownIdsRef.current = currentIds;

    if (newlyArrived.length > 0) {
      const latest = newlyArrived[0];
      setNewAuditAlert(latest);
      if (enabled && supported && Notification.permission === 'granted') {
        void dispatchBrowserNotification(
          'Hasil Pemeriksaan Skripsi Tersedia',
          `Tahap ${latest.stageLabel} — Skor ${latest.totalScore}/100 (${latest.verdict}).`
        );
      }
    }
  }, [publishedAudits, enabled, supported]);

  const enableNotifications = useCallback(async () => {
    setNotice(null);
    if (!supported) {
      setEnabled(true);
      safeWriteJson(enabledKey, true);
      setNotice(
        'Browser ini tidak mendukung notifikasi sistem. Pengingat di dalam aplikasi tetap diaktifkan.'
      );
      return;
    }

    if (Notification.permission === 'granted') {
      setPermission('granted');
      setEnabled(true);
      safeWriteJson(enabledKey, true);
      setNotice('Notifikasi aktif. Anda akan diberi tahu saat pemeriksaan dosen selesai.');
      void dispatchBrowserNotification(
        'Notifikasi Portal Mahasiswa Aktif',
        'Anda akan menerima info ketika hasil pemeriksaan dosen tersedia.'
      );
      return;
    }

    if (Notification.permission === 'denied') {
      setPermission('denied');
      setEnabled(false);
      safeWriteJson(enabledKey, false);
      setNotice(
        'Izin notifikasi diblokir di pengaturan browser. Aktifkan izin notifikasi situs ini melalui pengaturan browser Anda.'
      );
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        setEnabled(true);
        safeWriteJson(enabledKey, true);
        setNotice('Notifikasi aktif. Anda akan diberi tahu saat pemeriksaan dosen selesai.');
        void dispatchBrowserNotification(
          'Notifikasi Portal Mahasiswa Aktif',
          'Anda akan menerima info ketika hasil pemeriksaan dosen tersedia.'
        );
      } else {
        setEnabled(false);
        safeWriteJson(enabledKey, false);
        setNotice(
          'Izin notifikasi belum diberikan. Anda tetap akan melihat penanda di dalam aplikasi.'
        );
      }
    } catch {
      setNotice('Tidak dapat meminta izin notifikasi pada browser ini.');
    }
  }, [supported, enabledKey]);

  const disableNotifications = useCallback(() => {
    setEnabled(false);
    safeWriteJson(enabledKey, false);
    setNotice('Notifikasi browser dinonaktifkan.');
  }, [enabledKey]);

  const dismissAlert = useCallback(() => {
    setNewAuditAlert(null);
  }, []);

  const markAuditSeen = useCallback(
    (auditId: string) => {
      setSeenIds((prev) => {
        if (prev.includes(auditId)) return prev;
        const next = [auditId, ...prev].slice(0, 100);
        safeWriteJson(seenKey, next);
        return next;
      });
    },
    [seenKey]
  );

  const markAllSeen = useCallback(() => {
    const allIds = publishedAudits.map((a) => a.id).slice(0, 100);
    setSeenIds((prev) => {
      const merged = Array.from(new Set([...allIds, ...prev])).slice(0, 100);
      safeWriteJson(seenKey, merged);
      return merged;
    });
    setNewAuditAlert(null);
  }, [publishedAudits, seenKey]);

  return {
    supported,
    permission,
    enabled,
    notice,
    unreadCount,
    newAuditAlert,
    enableNotifications,
    disableNotifications,
    dismissAlert,
    markAuditSeen,
    markAllSeen,
  };
}
