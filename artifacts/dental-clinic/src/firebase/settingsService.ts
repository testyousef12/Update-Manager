import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './config';

export interface TextBeeSettings {
  apiKey: string;
  deviceId: string;
  clinicPhone: string;
  clinicName: string;
}

const SETTINGS_DOC = 'settings/textbee';
const LS_KEY = 'textbee_settings';

export async function getTextBeeSettings(): Promise<TextBeeSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'textbee'));
    if (snap.exists()) {
      const data = snap.data() as TextBeeSettings;
      localStorage.setItem(LS_KEY, JSON.stringify(data));
      return data;
    }
  } catch {
    // Firestore not accessible — fall back to localStorage
  }
  const raw = localStorage.getItem(LS_KEY);
  if (raw) {
    try { return JSON.parse(raw) as TextBeeSettings; } catch { return null; }
  }
  return null;
}

export async function saveTextBeeSettings(data: TextBeeSettings): Promise<void> {
  localStorage.setItem(LS_KEY, JSON.stringify(data));
  try {
    await setDoc(doc(db, 'settings', 'textbee'), data);
  } catch {
    // Firestore not accessible — saved to localStorage only
  }
}

export { SETTINGS_DOC };
