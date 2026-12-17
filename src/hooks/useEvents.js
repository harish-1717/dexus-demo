import { useEffect, useState, useCallback } from 'react';
import { fetchEvents, fetchPaymentSettings, normalizeEvent } from '../firebase/firestore';
import { DEFAULT_EVENTS_SEED, DEFAULT_PAYMENT_SETTINGS } from '../data/symposiumData';

const INITIAL_EVENTS = DEFAULT_EVENTS_SEED.map((ev) => normalizeEvent(ev));
let cachedEvents = null;
let cachedPaymentSettings = null;
let eventsInFlight = null;
let settingsInFlight = null;

export function invalidateEventsCache() {
  cachedEvents = null;
  eventsInFlight = null;
}

export function invalidateSettingsCache() {
  cachedPaymentSettings = null;
  settingsInFlight = null;
}

export function useEvents() {
  const [events, setEvents] = useState(cachedEvents || INITIAL_EVENTS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async (force = false) => {
    if (!force && cachedEvents) {
      setEvents(cachedEvents);
      setLoading(false);
      return cachedEvents;
    }
    setError('');
    try {
      if (force || !eventsInFlight) {
        eventsInFlight = fetchEvents().finally(() => {
          eventsInFlight = null;
        });
      }
      const list = await eventsInFlight;
      if (Array.isArray(list) && list.length > 0) {
        cachedEvents = list;
        setEvents(list);
        return list;
      }
      return INITIAL_EVENTS;
    } catch (err) {
      setError(err.message || 'Failed to load events from Firestore.');
      return INITIAL_EVENTS;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { events, loading, error, reload };
}

export function usePaymentSettings() {
  const [settings, setSettings] = useState(cachedPaymentSettings || DEFAULT_PAYMENT_SETTINGS);
  const [loading, setLoading] = useState(!cachedPaymentSettings);

  const reload = useCallback(async (force = false) => {
    if (!force && cachedPaymentSettings) {
      setSettings(cachedPaymentSettings);
      setLoading(false);
      return cachedPaymentSettings;
    }
    setLoading(true);
    try {
      if (force || !settingsInFlight) {
        settingsInFlight = fetchPaymentSettings().finally(() => {
          settingsInFlight = null;
        });
      }
      const data = await settingsInFlight;
      cachedPaymentSettings = data;
      setSettings(data);
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { settings, loading, reload };
}
