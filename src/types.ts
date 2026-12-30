export type PlaceCategory = 'Cafe' | 'Food' | 'Stay' | 'Shopping';

export type PlaceStatus = 'inbox' | 'todo' | 'visited';

export type MainTab = 'inbox' | 'tracker' | 'map' | 'profile';

export type TrackerSubTab = 'todo' | 'reminders' | 'visited';

export type MapFilter = 'all' | 'todo' | 'visited';

export interface Place {
  id: string;
  title: string;
  category: PlaceCategory;
  city: string;
  address: string;
  image: string;
  distance: string;
  source: string;
  creatorHandle: string;
  reelCaption: string;
  reelUrl: string;
  gps: string;
  confidence: string;
  notes: string;
  status: PlaceStatus;
  hasReminder: boolean;
  reminderLabel: string;
  onMap: boolean;
  rating: string;
  mapCoords: {
    top: string;
    left: string;
  };
}

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'info' | 'error';
}

export interface AppState {
  isAuthenticated: boolean;
  userId: string;
  userEmail: string;
  userName: string;
  userInitials: string;
  places: Place[];
  notificationsEnabled: boolean;
}

export interface SharedIntentPayload {
  text: string;
  subject?: string;
  timestamp: number;
}
