// @ts-nocheck
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  Home, MessageCircle, ShieldCheck, User, Bell, 
  Search, Plus, XCircle, Trash2, Edit3, 
  Send, LogOut, Settings, Pin,
  LayoutGrid, ShieldAlert, TrendingUp, Phone, CheckCircle, ArrowLeft, 
  Globe, ArrowRight, Loader2, MapPin, Mic, Camera, X, Play, AlertOctagon, 
  CheckCheck, Hexagon, GraduationCap, Pause, Copy, Check, Radio, Eye, EyeOff, Shield, Info, RefreshCw
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged, 
  signOut 
} from 'firebase/auth';
import { 
  getFirestore, 
  initializeFirestore, 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  updateDoc, 
  addDoc, 
  increment,
  query,
  where,
  getDoc,
  getDocFromServer,
  memoryLocalCache
} from 'firebase/firestore';
import { 
   LineChart, Line, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList
} from 'recharts';
import { Volume2, VolumeX, Megaphone, Download, Save, Smartphone } from 'lucide-react';
// --- Inlined Fast Cache Helpers (self-contained for single-file deploy) ---
// Two-tier quota-safe offline cache:
// 1) localStorage ("lite" compact snapshot) for 0ms synchronous first-frame display
// 2) IndexedDB ("full" snapshot incl. base64 images) for ~10ms hydration without 5MB localStorage overflow

const IDB_NAME = 'tp_school_fast_cache_v1';
const IDB_STORE = 'kv';
const MAX_LS_CHARS = 1400000; // ~1.4MB per key cap so localStorage stays safely below iOS 5MB limit

let _dbPromise = null;
const openCacheDB = () => {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (_dbPromise) return _dbPromise;
  _dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        } catch {}
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        _dbPromise = null;
        resolve(null);
      };
      req.onblocked = () => resolve(null);
    } catch {
      _dbPromise = null;
      resolve(null);
    }
  });
  return _dbPromise;
};

const loadFastCacheSync = (key, fallback, legacyKey = null) => {
  try {
    const raw = localStorage.getItem(`tp_lite_${key}`) || (legacyKey ? localStorage.getItem(legacyKey) : null);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const loadFastCacheIDB = async (key) => {
  try {
    const db = await openCacheDB();
    if (!db) return null;
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result !== undefined ? req.result : null);
        req.onerror = () => resolve(null);
        tx.onerror = () => resolve(null);
        tx.onabort = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  } catch {
    return null;
  }
};

const putIDBSafe = async (key, value) => {
  try {
    const db = await openCacheDB();
    if (!db) return false;
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  } catch {
    return false;
  }
};

const clearIDBSafe = async () => {
  try {
    const db = await openCacheDB();
    if (!db) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } catch {}
};

const _timers = {};
const saveFastCache = (key, value, liteTransform = null, legacyKey = null, delayMs = 250) => {
  try {
    if (_timers[key]) clearTimeout(_timers[key]);
    _timers[key] = setTimeout(() => {
      delete _timers[key];
      const run = async () => {
        // 1) Save full payload to IndexedDB (with graceful eviction on QuotaExceededError)
        const ok = await putIDBSafe(key, value);
        if (!ok && liteTransform) {
          await clearIDBSafe();
          await putIDBSafe(key, liteTransform(value));
        }

        // 2) Save instant synchronous payload to localStorage
        const liteKey = `tp_lite_${key}`;
        let lsPayload = value;
        try {
          const fullStr = JSON.stringify(value);
          if (fullStr.length <= MAX_LS_CHARS) {
            localStorage.setItem(liteKey, fullStr);
            if (legacyKey) {
              try { localStorage.removeItem(legacyKey); } catch {}
            }
            return;
          }
        } catch {}

        if (liteTransform) {
          lsPayload = liteTransform(value);
        }
        try {
          const liteStr = JSON.stringify(lsPayload);
          if (liteStr.length <= MAX_LS_CHARS) {
            localStorage.setItem(liteKey, liteStr);
            if (legacyKey) {
              try { localStorage.removeItem(legacyKey); } catch {}
            }
          }
        } catch {
          // Quota tight: free legacy bulky cache keys first and retry once
          try {
            if (legacyKey) localStorage.removeItem(legacyKey);
            localStorage.removeItem('tp_cache_locations');
            localStorage.removeItem('tp_cache_chats');
            localStorage.removeItem('tp_cache_users');
            const liteStr = JSON.stringify(lsPayload);
            if (liteStr.length <= 600000) localStorage.setItem(liteKey, liteStr);
          } catch {}
        }
      };

      if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(() => { run(); }, { timeout: 1500 });
      } else {
        run();
      }
    }, delayMs);
  } catch {}
};

const stripHeavyLocations = (list) =>
  (Array.isArray(list) ? list : []).map((item) => {
    if (!item || typeof item !== 'object') return item;
    const img = typeof item.image === 'string' ? item.image : '';
    const isHeavy = img.length > 25000 && img.startsWith('data:');
    return isHeavy ? { ...item, image: '', _hasImage: true } : item;
  });

const stripHeavyUsers = (list) =>
  (Array.isArray(list) ? list : []).map((u) => {
    if (!u || typeof u !== 'object') return u;
    const av = typeof u.avatar === 'string' ? u.avatar : '';
    const isHeavy = av.length > 12000 && av.startsWith('data:');
    return isHeavy ? { ...u, avatar: '' } : u;
  });

const stripHeavyChats = (list) =>
  (Array.isArray(list) ? list.slice(-150) : []).map((m) => {
    if (!m || typeof m !== 'object') return m;
    const copy = { ...m };
    if (typeof copy.image === 'string' && copy.image.length > 15000 && copy.image.startsWith('data:')) copy.image = '';
    if (typeof copy.audio === 'string' && copy.audio.length > 15000) copy.audio = '';
    if (typeof copy.audioData === 'string' && copy.audioData.length > 15000) copy.audioData = '';
    return copy;
  });

// --- Inlined Extra KH/EN i18n Dictionary (self-contained for single-file deploy) ---
// Comprehensive Khmer -> English translations covering 100% of UI labels, toasts, modals,
// admin panel, reports, security logs, device admin, and common local place names.

const I18N_EXACT_ONLY = {
  'ស': 'White',
};

const I18N_EXTRA = {
  // Brand / Header / Sidebar / Gateway
  'វិទ្យាល័យស្តៅសន្តិភាព - ប្រព័ន្ធទិន្នន័យភូមិ-ឃុំ': 'Sdao Santepheap High School - Village-Commune Data System',
  'វិទ្យាល័យស្តៅសន្តិភាព': 'Sdao Santepheap High School',
  'វិស្តៅសន្តិភាព': 'Sdao Santepheap',
  'វិ.ស្តៅសន្តិភាព': 'Sdao Santepheap',
  'យុវជន vmc វិ.ស្តៅសន្តិភាព 2026': 'VMC Youth Sdao Santepheap 2026',
  'ស្វាគមន៍មកកាន់ប្រព័ន្ធព័ត៌មានវិទ្យាល័យ': 'Welcome to the High School Info System',
  'ប្រព័ន្ធទិន្នន័យភូមិ-ឃុំ នៃស្រុករតនមណ្ឌល ដែលជួយសម្រួលដល់ការទំនាក់ទំនង និងផ្ដល់ព័ត៌មានរហ័សទាន់ចិត្តដល់ប្រជាពលរដ្ឋ និងយុវជន។': "Ratanak Mondul district's commune-village database system facilitating communication and fast information for citizens and youth.",
  'ចុះឈ្មោះចូលប្រើ': 'Register / Login',
  'រំលង (ចូលជាភ្ញៀវ)': 'Skip (Guest)',
  'ការបង្កើតគណនីថ្មី': 'Create New Account',
  'គណនីនេះនឹងត្រូវភ្ជាប់សម្រាប់ឧបករណ៍បច្ចុប្បន្នរបស់អ្នកតែប៉ុណ្ណោះ។': 'This account will be linked to your current device only.',
  'បង្កើតគណនី': 'Create Account',
  'ម៉ឺនុយទំព័រ': 'Navigation Menu',
  'ការជូនដំណឹង': 'Notifications',
  'សារក្នុងប្រព័ន្ធ': 'messages',
  'គ្មានសារថ្មីទេ': 'No new messages',
  'ស្វែងរកទីតាំង ឬសេវាកម្ម...': 'Search locations or services...',
  'ស្វែងរកទីតាំង ឬសេវាកម្ម': 'Search locations or services',
  'ចូលប្រើប្រាស់ Web App (បានស្តារមកវិញ)': 'Opened Web App (restored)',
  'ចូលប្រើប្រាស់ Web App (បានស្តារមកវិញ': 'Opened Web App (restored',
  'ចូលប្រើប្រាស់ Web App': 'Opened Web App',
  'បានចុះឈ្មោះចូលប្រើប្រាស់ Web App': 'registered for the Web App',
  'បានចូលទៅក្នុងកម្មវិធី Web App': 'Entered the Web App',

  // Home / Info
  'ទិន្នន័យសំខាន់ៗ នៅទីនេះ!': 'Key Data Right Here!',
  'ទិន្នន័យសំខាន់ៗ នៅទីនេះ': 'Key Data Right Here',
  'រហ័ស ងាយស្រួល និងជឿជាក់បាន ១០០%': 'Fast, easy and 100% reliable',
  'ស្វែងយល់': 'Explore',
  'ជម្រើសទីតាំង': 'Location Options',
  'ទិន្នន័យដែលបានបញ្ចូល': 'Added Data',
  'មើលទាំងអស់': 'View All',
  'មុខងារកំពុងអភិវឌ្ឍ (Under Development) ⚠️': 'Feature under development ⚠️',
  'គ្មានទិន្នន័យត្រូវនឹង': 'No data matching',
  'ស្វែងរកទីតាំង GPS ជិតខ្ញុំ': 'Find nearest GPS location',
  'ជ្រើសរើសប្រព័ន្ធ / លេខទូរស័ព្ទ': 'Choose carrier / phone number',
  'គ្មានលេខទូរស័ព្ទសម្រាប់ទំនាក់ទំនងឡើយ': 'No phone number available',
  '🌐 បើកមើលវីដេអូដោយផ្ទាល់ (Open Video Link)': '🌐 Open Video Link',
  'បើកមើលវីដេអូដោយផ្ទាល់ (Open Video Link)': 'Open Video Link',
  'បើកមើលវីដេអូដោយផ្ទាល់': 'Open Video Link',
  'កំពុងទាញយកទិន្នន័យ សូមរង់ចាំបន្តិច...': 'Loading data, please wait...',
  'កំពុងទាញយកទិន្នន័យ សូមរង់ចាំបន្តិច': 'Loading data, please wait',
  'កំពុងទាញយកទិន្នន័យពី Database...': 'Loading data from database...',
  'កំពុងទាញយកទិន្នន័យពី Database': 'Loading data from database',
  'មានបញ្ហាក្នុងការទាញទិន្នន័យ:': 'Error loading data:',
  'មានបញ្ហាក្នុងការទាញទិន្នន័យ': 'Error loading data',
  'សូមពិនិត្យការភ្ជាប់អ៊ីនធឺណិត រួចចុច': 'Please check your internet connection and tap',
  'ព្យាយាមម្តងទៀត': 'Try again',
  'ទាញឡើងវិញ': 'Reload',
  'គណនីរបស់អ្នកត្រូវបានលុបចេញពីប្រព័ន្ធទាំងស្រុង!': 'Your account has been completely removed from the system!',
  'គណនីរបស់អ្នកត្រូវបានលុបចេញពីប្រព័ន្ធទាំងស្រុង': 'Your account has been completely removed from the system',
  'គណនីរបស់អ្នកត្រូវបានផ្អាកបណ្តោះអាសន្ន។ សូមរង់ចាំ។': 'Your account is temporarily locked. Please wait.',

  // Reports & ReportEditor
  'អ្នកប្រើប្រាស់សរុប': 'Total Users',
  'អ្នកចុះឈ្មោះប្រើប្រាស់ (លេខមូលដ្ឋាន)': 'Registered Users (Base Number)',
  'អ្នកចុះឈ្មោះប្រើប្រាស់ (លេខមូលដ្ឋាន': 'Registered Users (Base Number',
  'អ្នកចុះឈ្មោះប្រើប្រាស់': 'Registered Users',
  'ចំនួនដងចូលអ្នកប្រើប្រាស់ទាំងអស់+ អ្នកចុចរំលង': 'Total Visits + Guest Skips',
  'ចំនួនដងចូល+រំលង': 'Total Visits + Skips',
  'អ្នកចុចរំលង:': 'Guest skips:',
  'អ្នកចុចរំលង': 'Guest skips',
  'អ្នកចូលពិតដែលរាប់ហើយ (តុលា-វិច្ឆិកា + ចុះឈ្មោះថ្មី):': 'Counted live users (Oct-Nov + new):',
  'អ្នកចូលពិតដែលរាប់ហើយ (តុលា-វិច្ឆិកា + ចុះឈ្មោះថ្មី)': 'Counted live users (Oct-Nov + new)',
  'អ្នកចូលពិតដែលរាប់ហើយ (តុលា-វិច្ឆិកា + ចុះឈ្មោះថ្មី': 'Counted live users (Oct-Nov + new',
  'បង្ហាញក្នុងរបាយការណ៍:': 'Shown in report:',
  'បង្ហាញក្នុងរបាយការណ៍': 'Shown in report',
  'កែចំនួនទិន្នន័យរបាយការណ៍': 'Edit Report Data Counts',
  'កែរបាយការណ៍': 'Edit Report',
  'កែទិន្នន័យ': 'Edit Data',
  'ពិត (ស្វ័យប្រវត្តិ)': 'Actual (Auto)',
  'ពិត (ស្វ័យប្រវត្តិ': 'Actual (Auto',
  'បង្ហាញតារាងវិញ': 'Show table again',
  'បានបង្ហាញតារាងវិញ ✅': 'Table shown again ✅',
  'បានលាក់តារាង': 'Table hidden',
  'លាក់តារាង (Remove)': 'Hide table',
  'លាក់តារាង (Remove': 'Hide table',
  'លាក់តារាង': 'Hide table',
  'តារាងត្រូវបានលាក់ · ចុច': 'Table is hidden · Tap',
  'ដើម្បីកែបន្ត': 'to keep editing',
  'រក្សាទុករបាយការណ៍រួចរាល់ ✅': 'Report saved ✅',
  'រក្សាទុកមិនបាន': 'Could not save',
  'កំពុងរក្សាទុក...': 'Saving...',
  'កំពុងរក្សាទុក': 'Saving',
  'ខែធ្នូ': 'December',
  'បន្ថយខែធ្នូ': 'Decrease December',
  'បន្ថែមខែធ្នូ': 'Increase December',
  'បង្ហាញ': 'Shown',

  // Account & Profile
  'ការពិពណ៌នាអំពីខ្លួនអ្នក (ឧ. ទីតាំង, @telegram, លីង...)': 'About you (e.g. location, @telegram, link...)',
  'ការពិពណ៌នាអំពីខ្លួនអ្នក (ឧ. ទីតាំង, @telegram, លីង': 'About you (e.g. location, @telegram, link',
  'Admin Portal របស់ប្រព័ន្ធ': 'System Admin Portal',
  'របស់ប្រព័ន្ធ': 'System',
  'មិនអាចប្តូរឈ្មោះ ADMIN បានទេ': 'Cannot change ADMIN name',
  'ហាមឃាត់! ឈ្មោះដែលមានពាក្យ ADMIN ត្រូវបានរក្សាទុកសម្រាប់អភិបាលប្រព័ន្ធតែប៉ុណ្ណោះ។': 'Forbidden! Names containing ADMIN are reserved for administrators only.',
  'ត្រូវបានរក្សាទុកសម្រាប់អភិបាលប្រព័ន្ធតែប៉ុណ្ណោះ។': 'is reserved for administrators only.',
  'ហាមឃាត់! ឈ្មោះ': 'Forbidden! Name',
  'ឈ្មោះមិនត្រឹមត្រូវ! (សូមប្រើឈ្មោះពិត ត្រកូល និងនាមឲ្យបានត្រឹមត្រូវ)': 'Invalid name! (Please use your real full name)',
  'ឈ្មោះមិនត្រឹមត្រូវ! (សូមប្រើឈ្មោះពិត ត្រកូល និងនាមឲ្យបានត្រឹមត្រូវ': 'Invalid name! (Please use your real full name',
  'ឧ: រ៉ាមីត': 'e.g. Ramit',
  'រក្សាទុកក្នុងទិន្នន័យបណ្តោះអាសន្នជោគជ័យ (Offline)': 'Saved to local cache (Offline)',
  'រក្សាទុកក្នុងទិន្នន័យបណ្តោះអាសន្នជោគជ័យ (Offline': 'Saved to local cache (Offline',
  'មិនអាចរក្សាទុករូបភាពបានទេ': 'Could not save image',
  'មិនអាចរក្សាទុកបានទេ:': 'Could not save:',
  'មិនអាចរក្សាទុកបានទេ': 'Could not save',
  'បញ្ហាក្នុងការរក្សាទុកទិន្នន័យទៅកាន់ Server': 'Error saving data to server',
  'បច្ចុប្បន្នកំពុងស្ថិតក្នុង Offline Sandbox': 'Currently in Offline Sandbox mode',
  '⚠️ អ្នកកំពុងព្យាយាមធ្វើសកម្មភាពព្យាបាទ! Admin កំពុងតាមដានអ្នក!!': '⚠️ Suspicious activity detected! Admin is monitoring you!!',
  'អ្នកកំពុងព្យាយាមធ្វើសកម្មភាពព្យាបាទ! Admin កំពុងតាមដានអ្នក': 'Suspicious activity detected! Admin is monitoring you',

  // Chat & Calls & GPS
  'ឆាត': 'Chat',
  'មុខងារឆាតត្រូវបានបិទជាបណ្តោះអាសន្នដោយ Admin': 'Chat is temporarily disabled by Admin',
  'មុខងារផ្ញើសារត្រូវបានបិទជាបណ្តោះអាសន្ន': 'Messaging is temporarily disabled',
  'មិនអាចឆាតទៅកាន់ម្ចាស់ទីតាំងនេះបានទេ': 'Cannot chat with this location owner',
  'នេះជាទីតាំងដែលអ្នកបានបញ្ចូលដោយខ្លួនឯង': 'This is a location you added yourself',
  'នេះជាទីតាំងរបស់អ្នកផ្ទាល់': 'This is your own location',
  'កំពុងបើកបន្ទប់ឆាត...': 'Opening chat room...',
  'កំពុងបើកបន្ទប់ឆាត': 'Opening chat room',
  'ម្ចាស់ទីតាំង': 'Location owner',
  'សូមចុះឈ្មោះគណនីជាមុនសិន ដើម្បីផ្ញើទីតាំងបាន': 'Please register an account first to send your location',
  'មិនអាចផ្ញើទីតាំងទៅកាន់ម្ចាស់ទិន្នន័យនេះបានទេ (គ្មានគណនី)': 'Cannot send location to this owner (no account)',
  'មិនអាចផ្ញើទីតាំងទៅកាន់ម្ចាស់ទិន្នន័យនេះបានទេ (គ្មានគណនី': 'Cannot send location to this owner (no account',
  'មិនអាចផ្ញើទីតាំងបានទេក្នុង Sandbox Mode': 'Cannot send location in Sandbox Mode',
  'កំពុងបញ្ជូនទីតាំងទៅកាន់ម្ចាស់ទិន្នន័យ...': 'Sending location to owner...',
  'កំពុងបញ្ជូនទីតាំងទៅកាន់ម្ចាស់ទិន្នន័យ': 'Sending location to owner',
  'មានបញ្ហាក្នុងការផ្ញើទីតាំង': 'Error sending location',
  'កំពុងស្វែងរកទីតាំងរបស់អ្នក (GPS)...': 'Finding your location (GPS)...',
  'កំពុងស្វែងរកទីតាំងរបស់អ្នក (GPS': 'Finding your location (GPS',
  'សូមអនុញ្ញាតសិទ្ធិប្រើប្រាស់ Location (GPS) ជាមុនសិន': 'Please allow Location (GPS) access first',
  'មិនអាចខលបានទេក្នុង Sandbox Mode (គ្មាន Database)': 'Cannot call in Sandbox Mode (no database)',
  'មិនអាចខលបានទេក្នុង Sandbox Mode (គ្មាន Database': 'Cannot call in Sandbox Mode (no database',
  'ការហៅត្រូវបានបដិសេធ': 'Call declined',
  'សូមអនុញ្ញាតសិទ្ធិប្រើប្រាស់ Camera & Mic': 'Please allow Camera & Mic access',
  'សូមអនុញ្ញាតសិទ្ធិប្រើប្រាស់ Microphone': 'Please allow Microphone access',
  'បរាជ័យក្នុងការភ្ជាប់ Media Devices': 'Failed to connect media devices',
  'ខល (Voice Call)': 'Voice Call',
  'ខល (Voice Call': 'Voice Call',
  'Call ទូរស័ព្ទ': 'Phone Call',
  'ចាប់ទីតាំងបានជោគជ័យ': 'Location captured successfully',
  'ចាប់កូអរដោនេ GPS និងបញ្ចូលជោគជ័យ': 'GPS coordinates captured and filled',
  'សូមចុចបើកចាប់យក GPS ឧបករណ៍របស់អ្នកជាមុនសិន!': 'Please enable your device GPS first!',
  'សូមចុចបើកចាប់យក GPS ឧបករណ៍របស់អ្នកជាមុនសិន': 'Please enable your device GPS first',
  'មិនអាចផ្ញើក្នុង Offline Sandbox ទេ': 'Cannot send in Offline Sandbox',
  'មិនអាចផ្ញើឯកសារក្នុង Sandbox Mode បានទេ': 'Cannot send files in Sandbox Mode',
  'មានបញ្ហាក្នុងការផ្ញើសារសំឡេង': 'Error sending voice message',
  'សូមចូលទៅកាន់គណនីដើម្បីកំណត់ឈ្មោះ មុននឹងប្រើប្រាស់សេវាកម្មរាយការណ៍។': 'Please go to Account to set your name before using this service.',
  'សកម្មភាពសន្ទនារបស់អ្នកត្រូវបានតាមដាន។ សូមរក្សាពាក្យសម្តីសមរម្យ។': 'Your chat activity is monitored. Please use respectful language.',
  'សកម្មភាពសន្ទនារបស់អ្នកត្រូវបានតាមដាន। សូមរក្សាពាក្យសម្តីសមរម្យ។': 'Your chat activity is monitored. Please use respectful language.',
  'ពាក្យសម្តីមិនសមរម្យត្រូវបានរកឃើញ! គណនីត្រូវបានផ្ញើជូន Admin ពិនិត្យ': 'Inappropriate language detected! Account reported to Admin',
  'ការព្រមានការប្រើប្រាស់ពាក្យសំដី ⚠️': 'Language warning ⚠️',
  'ការព្រមានពីអភិបាលប្រព័ន្ធ ⚠️': 'Warning from Administrator ⚠️',
  'អ្នកបានប្រើប្រាស់ពាក្យពេចន៍មិនសមរម្យ។': 'You used inappropriate language.',
  'អ្នកទាំងពីរជាមិត្តភក្តិនឹងគ្នារួចហើយ': 'You are already friends',
  'បានផ្ញើសំណើរសុំធ្វើមិត្តទៅកាន់': 'Sent a friend request to',
  'បានក្លាយជាមិត្តភក្តិ!': 'are now friends!',
  'បានក្លាយជាមិត្តភក្តិ': 'are now friends',
  'អ្នក និង': 'You and',
  'ចេញពីបញ្ជីមិត្តភក្តិមែនទេ?': 'from your friends list?',
  'ចេញពីបញ្ជីមិត្តភក្តិមែនទេ': 'from your friends list',
  'ចេញពីបញ្ជីមិត្តភក្តិ': 'from friends list',
  'មិត្តភក្តិ': 'Friends',
  'ឯកជន': 'Private',
  'ឆ្លើយតបរហ័ស': 'Fast reply',

  // Add/Edit Location & Forms
  'រូបភាព (ចុចលើរូបដើម្បីប្តូរ / គូស Blur) *': 'Image (tap to change / draw blur) *',
  'រូបភាព (Upload Picture)': 'Image (Upload Picture)',
  'គូស Blur បិទបាំងភាពឯកជន (Draw to Blur)': 'Draw to Blur',
  'គូស Blur បិទបាំងភាពឯកជន (Draw to Blur': 'Draw to Blur',
  '👆 អូសដៃគូសលើរូបដើម្បីធ្វើឲ្យព្រិល': '👆 Drag across the image to blur',
  'អូសដៃគូសលើរូបដើម្បីធ្វើឲ្យព្រិល': 'Drag across the image to blur',
  'រូបភាពដើម': 'Original image',
  'បាន Restore រូបភាពដើមមកវិញ ✅': 'Original image restored ✅',
  'រក្សាទុករូបភាព': 'Save image',
  'ជ្រើសរើសរូបភាពថ្មី (Upload)': 'Choose new image (Upload)',
  'ជ្រើសរើសរូបភាពថ្មី (Upload': 'Choose new image (Upload',
  'ជ្រើសរើសរូបភាព': 'Choose image',
  'Upload រូបភាព': 'Upload image',
  'ទម្រង់ JSON មិនត្រឹមត្រូវ សូមពិនិត្យម្តងទៀត': 'Invalid JSON format, please check again',
  'ទម្រង់ JSON មិនត្រឹមត្រូវ': 'Invalid JSON format',
  'បានរក្សាទុកការកែប្រែដោយជោគជ័យ ✅': 'Changes saved successfully ✅',
  'ថែមឈ្មោះ': 'Add name',
  'ថែមលេខ': 'Add number',
  'ចំណងជើងទី': 'Title #',
  'ចំណងជើង...': 'Title...',
  'ចំណងជើង': 'Title',
  'អត្ថបទខាងក្រោមចំណងជើង': 'Body text below title',
  'អត្ថបទមិនអាចទទេរបានទេ': 'Text cannot be empty',
  'អត្ថបទ...': 'Text...',
  'អត្ថបទ': 'Text',
  '+ បន្ថែមចំណងជើង និងអត្ថបទថ្មី': '+ Add new heading & text',
  'បន្ថែមចំណងជើង និងអត្ថបទថ្មី': 'Add new heading & text',
  'YouTube ឬ Facebook Video URL': 'YouTube or Facebook Video URL',
  'ឬ Facebook Video URL': 'or Facebook Video URL',
  'ឧ. https://www.youtube.com/watch?v=... ឬ លីងវីដេអូ Facebook': 'e.g. https://www.youtube.com/watch?v=... or Facebook video link',
  'សំណើរជោគជ័យ ✅': 'Request submitted ✅',
  'សំណើរជោគជ័យ': 'Request submitted',
  'សំណើរដែលអ្នកបានផ្ញើរត្រូវបានបញ្ជូន ហើយកំពុងរង់ចាំការត្រួតពិនិត្យពី Admin។': 'Your request has been sent and is awaiting Admin review.',

  // Ban / Appeal / Camera
  '១. ថតរូបមុខបញ្ជាក់អត្តសញ្ញាណ *': '1. Take a face photo for verification *',
  '២. លិខិតបញ្ជាក់សេចក្តីសន្យា *': '2. Written promise statement *',
  'ថតរូបមុខផ្ទាល់ (Open Camera)': 'Open Camera',
  'ថតរូបមុខផ្ទាល់ (Open Camera': 'Open Camera',
  'ថតយក (Capture)': 'Capture',
  'ថតយក (Capture': 'Capture',
  'ថតម្តងទៀត': 'Retake',
  'ថតរូបបញ្ជាក់អត្តសញ្ញាណបានជោគជ័យ ✅': 'Verification photo captured ✅',
  'កំពុងបើកកាមេរ៉ាស្កែនផ្ទៃមុខ...': 'Opening face camera...',
  'កំពុងបើកកាមេរ៉ាស្កែនផ្ទៃមុខ': 'Opening face camera',
  'បរាជ័យក្នុងការបើកកាមេរ៉ាពិតប្រាកដ': 'Failed to open camera',
  'មានបញ្ហាក្នុងការថតរូប': 'Error taking photo',
  'សូមថតរូបមុខដើម្បីបញ្ជាក់អត្តសញ្ញាណជាមុនសិន': 'Please take a verification photo first',
  'សូមសរសេរព័រណានៃការសន្យារបស់អ្នក': 'Please write your promise statement',
  'សរសេរការសន្យារបស់អ្នកនៅទីនេះ...': 'Write your promise here...',
  'សរសេរការសន្យារបស់អ្នកនៅទីនេះ': 'Write your promise here',
  'បញ្ជាក់ការផ្ញើសំណើរ': 'Confirm submission',
  'សំណើរនេះនិងផ្ញើរទៅកាន់ admin page (អ្នកគ្រប់គ្រង) ដើម្បីពិនិត្យមើលកំហុសរបស់អ្នកសូមរងចាំរយះពេល 2-3នាទី។': 'This request will be sent to the Admin page for review. Please wait 2-3 minutes.',
  'Back (កែតម្រូវ)': 'Back (Edit)',
  'កែតម្រូវ': 'Edit',
  'យល់ព្រមផ្ញើ': 'Confirm & Send',
  'កំពុងផ្ញើសំណើរសុំបើកគណនី...': 'Submitting unblock appeal...',
  'កំពុងផ្ញើសំណើរសុំបើកគណនី': 'Submitting unblock appeal',
  'បានផ្ញើសំណើរសុំបើកគណនីវិញដោយជោគជ័យ។': 'Unblock appeal submitted successfully.',
  'មានបញ្ហាក្នុងការផ្ញើសំណើរ': 'Error submitting request',
  'សំណើរសុំបើកគណនីរបស់អ្នកបានបញ្ជូនទៅកាន់ Admin រួចរាល់ហើយ។ សូមរង់ចាំបន្តិច ដើម្បីឲ្យក្រុមការងារធ្វើការត្រួតពិនិត្យ និងសម្រេច។': 'Your unblock appeal has been sent to Admin. Please wait for our team to review and decide.',
  'សំណើរសម្រុះសម្រួលត្រូវបានបដិសេធ ❌': 'Appeal rejected ❌',
  'សំណើរសុំសម្រុះសម្រួលរបស់អ្នកត្រូវបានបដិសេធ។': 'Your appeal was rejected.',
  'សំណើរសុំសម្រុះសម្រួលរបស់អ្នកត្រូវបានបដិសេធ।': 'Your appeal was rejected.',
  'សំណើរសុំសម្រុះសម្រួលរបស់អ្នកត្រូវបានអនុម័ត។ គណនីត្រូវបានបើកឲ្យប្រើប្រាស់ធម្មតាវិញហើយ។': 'Your appeal was approved. Your account is now active again.',
  'សំណើរសុំសម្រុះសម្រួលរបស់អ្នកត្រូវបានអនុម័ត। គណនីត្រូវបានបើកឲ្យប្រើប្រាស់ធម្មតាវិញហើយ។': 'Your appeal was approved. Your account is now active again.',
  'គណនីត្រូវបានបើកវិញជោគជ័យ ✅': 'Account reopened successfully ✅',

  // Admin Dashboard & Tabs
  'តាមដាន & Alerts': 'Activity & Alerts',
  'ការតាមដានសកម្មភាពអ្នកប្រើប្រាស់ & Alerts': 'User Activity Tracking & Alerts',
  'តាមដាន និង Alert រាល់សកម្មភាពទាំងអស់របស់ User (ចូលកម្មវិធី, Call, ចុចមើលទិន្នន័យ, មើលផែនទី, ស្វែងរក, Pin ។ល។)': 'Track and alert on all user activity (app open, calls, views, maps, search, pins, etc.)',
  'តាមដាន និង Alert រាល់សកម្មភាពទាំងអស់របស់ User (ចូលកម្មវិធី, Call, ចុចមើលទិន្នន័យ, មើលផែនទី, ស្វែងរក, Pin ។ល។': 'Track and alert on all user activity (app open, calls, views, maps, search, pins, etc.',
  '១. អ្នកចុះឈ្មោះថ្មី (': '1. New Registrations (',
  '១. អ្នកចុះឈ្មោះថ្មី': '1. New Registrations',
  '២. សកម្មភាពទាំងអស់ (': '2. All Activity (',
  '២. សកម្មភាពទាំងអស់': '2. All Activity',
  'សមាជិកថ្មី': 'New member',
  'មានអ្នកចុះឈ្មោះថ្មី!': 'New member registered!',
  'មានអ្នកចុះឈ្មោះថ្មី': 'New member registered',
  'មិនទាន់មានអ្នកចុះឈ្មោះថ្មីទេ': 'No new registrations yet',
  'មិនទាន់មានសកម្មភាពប្រើប្រាស់ក្នុងប្រភេទនេះទេ': 'No activity in this category yet',
  'ចូលកម្មវិធី / ផ្សេងៗ': 'App open / Other',
  'ចូលប្រើកម្មវិធី': 'Opened app',
  'ចូលមើលទំព័រ': 'Viewed page',
  'ចុចមើលទិន្នន័យ': 'Viewed data',
  'មើលទិន្នន័យ': 'View data',
  'ចុចមើលផែនទី': 'Viewed map',
  'មើលផែនទី': 'View map',
  'ចុចមើលស្រុក': 'Filtered district',
  'ចុចមើលតំបន់': 'Filtered region',
  'ចុចមើលប្រភេទទិន្នន័យ': 'Filtered category',
  'ចុចមើលរបៀបប្រើប្រាស់': 'Viewed how-to guide',
  'ចុចរកទីតាំងខ្ញុំ': 'Found my location',
  'ចុចបន្ថែមទិន្នន័យ': 'Tapped add data',
  'បើកផ្ទាំងបន្ថែមទិន្នន័យ': 'Opened add-data form',
  'Pin រក្សាទុកទីតាំង': 'Pinned location',
  'ដក Pin ទីតាំង': 'Unpinned location',
  'រក្សាទុកទីតាំង': 'Saved location',
  'សកម្មភាពក្នុងកម្មវិធី': 'In-app activity',
  'សកម្មភាព:': 'Actions:',
  'សកម្មភាព': 'Activity',
  'គោលដៅ:': 'Target:',
  'គោលដៅ': 'Target',
  'ឧបករណ៍:': 'Device:',
  'ឧបករណ៍': 'Device',
  'ស្នើដោយ:': 'Submitted by:',
  'ស្នើដោយ': 'Submitted by',
  'ឈ្មោះ:': 'Name:',
  'ឈ្មោះ': 'Name',
  'សម្អាត Logs': 'Clear Logs',
  'បានសម្អាតកំណត់ត្រាសកម្មភាពរួចរាល់ (អាចស្តារមកវិញបាន) ✅': 'Activity logs cleared (restorable) ✅',
  'ស្តារទិន្នន័យដែលបានលុប (': 'Restore cleared logs (',
  'ស្តារទិន្នន័យមកវិញ': 'Restore data',
  'ស្តារពីប្រអប់សារកណ្តឹង': 'Restore from bell notifications',
  'ទាញឈ្មោះសមាជិកមកវិញ': 'Restore member names',
  'បានស្តារទិន្នន័យចំនួន': 'Restored',
  'ត្រឡប់មកវិញជោគជ័យ ✅': 'items successfully ✅',
  'គ្មានទិន្នន័យបន្ថែមសម្រាប់ស្តារទេ (ទិន្នន័យដែលនៅសល់មានពេញអស់ហើយ)': 'No more data to restore (all existing records are shown)',
  'គ្មានទិន្នន័យបន្ថែមសម្រាប់ស្តារទេ (ទិន្នន័យដែលនៅសល់មានពេញអស់ហើយ': 'No more data to restore (all existing records are shown',
  'មានបញ្ហាក្នុងការស្តារទិន្នន័យ': 'Error restoring data',
  'កំណត់ត្រានឹងត្រូវរក្សាទុកក្នុងប្រព័ន្ធ (អាចចុច': 'Records will be archived in the system (you can tap',
  'ពេលក្រោយបាន)។ តើអ្នកចង់សម្អាតមែនទេ?': 'later). Do you want to clear?',
  'ពេលក្រោយបាន)។ តើអ្នកចង់សម្អាតមែនទេ': 'later). Do you want to clear',

  // Admin Send Message / Users / Security
  'វាយឈ្មោះសមាជិកដើម្បីស្វែងរក...': 'Type member name to search...',
  'វាយឈ្មោះសមាជិកដើម្បីស្វែងរក': 'Type member name to search',
  'រកមិនឃើញឈ្មោះ': 'Could not find name',
  'គ្មានឈ្មោះសមាជិកទេ': 'No members found',
  'ផ្ញើសារទៅ': 'Send message to',
  'បានផ្ញើសារទៅ': 'Sent message to',
  'សារពី Admin': 'Message from Admin',
  'សារប្រកាសពី Admin': 'Broadcast from Admin',
  'ផ្ញើសារប្រកាស (Broadcast)': 'Send Broadcast Message',
  'ផ្ញើសារប្រកាស (Broadcast': 'Send Broadcast Message',
  'សូមបញ្ជូលសារប្រកាសសិន': 'Please enter a broadcast message first',
  'តើអ្នកពិតជាចង់ផ្ញើសារនេះទៅកាន់ User ទាំងអស់មែនទេ? សារនេះនឹងធ្លាក់ចូលប្រអប់សាររបស់ User គ្រប់ៗគ្នា។': 'Send this message to ALL users? It will appear in every user inbox.',
  'បានផ្ញើសារប្រកាសទៅកាន់ User ទាំងអស់រួចរាល់ ✅': 'Broadcast sent to all users ✅',
  'មានបញ្ហាក្នុងការបញ្ជូន': 'Error sending',
  'ស្ថានភាព (Status)': 'Status',
  'លុបអ្នករើស (': 'Delete selected (',
  'លុបគណនី (Delete User)': 'Delete User',
  'លុបគណនីចេញពីទូរស័ព្ទ (Force Wiping Device)': 'Force Wipe Device',
  'លុបគណនីចេញពីទូរស័ព្ទ (Force Wiping Device': 'Force Wipe Device',
  'បណ្តេញចេញ (Force Logout)': 'Force Logout',
  'បណ្តេញចេញ (Force Logout': 'Force Logout',
  'ដក Device (Ban)': 'Ban Device',
  'ដក Device (Ban': 'Ban Device',
  'ព្រមាន (Warn)': 'Warn',
  'ព្រមាន (Warn': 'Warn',
  'បញ្ជូនការព្រមាន': 'Send Warning',
  'បានព្រមាន': 'Warned',
  'ព្រមាន': 'Warning',
  'បានដក Device របស់': 'Banned device of',
  'បានបញ្ជាលុប Web App ចេញពីទូរស័ព្ទរបស់': 'Sent force wipe command to',
  'ចេញពីទូរស័ព្ទ និងផ្តាច់ទិន្នន័យទាំងអស់ភ្លាមៗ។ ចង់បន្តទេ?': 'from their phone and clear all data immediately. Continue?',
  'ចេញពីទូរស័ព្ទ និងផ្តាច់ទិន្នន័យទាំងអស់ភ្លាមៗ។ ចង់បន្តទេ': 'from their phone and clear all data immediately. Continue',
  'ជារៀងរហូតមែនទេ? (គណនីនឹងត្រូវ Block)': 'permanently? (Account will be blocked)',
  'ជារៀងរហូតមែនទេ? (គណនីនឹងត្រូវ Block': 'permanently? (Account will be blocked',
  'តើអ្នកចង់បញ្ជូនសារព្រមានជាផ្លូវការទៅកាន់': 'Send an official warning message to',
  'តើអ្នកពិតជាចង់ផ្តាច់ និងដកសិទ្ធិប្រើប្រាស់ពី': 'Are you sure you want to ban and revoke access from',
  'តើអ្នកពិតជាចង់លុបគណនីដែលបានជ្រើសរើសទាំង': 'Delete all selected accounts',
  'តើអ្នកពិតជាចង់លុបគណនីរបស់': 'Delete account of',
  'តើអ្នកពិតជាចង់លុបកំណត់ត្រាសុវត្ថិភាពនេះមែនទេ?': 'Are you sure you want to delete this security log?',
  'តើអ្នកពិតជាចង់លុបកំណត់ត្រាសុវត្ថិភាពនេះមែនទេ': 'Are you sure you want to delete this security log',
  'តើអ្នកពិតជាចង់លុបទំនាក់ទំនងឆាតនេះមែនទេ?': 'Are you sure you want to delete this chat contact?',
  'តើអ្នកពិតជាចង់លុបទំនាក់ទំនងឆាតនេះមែនទេ': 'Are you sure you want to delete this chat contact',
  'តើអ្នកពិតជាចង់បដិសេធ និងលុបសំណើរនេះមែនទេ?': 'Are you sure you want to reject and delete this request?',
  'តើអ្នកពិតជាចង់បដិសេធ និងលុបសំណើរនេះមែនទេ': 'Are you sure you want to reject and delete this request',
  'តើអ្នកពិតជាចង់លុបប៊ូតុងមុខងារនេះចេញពីផ្ទាំង Admin មែនទេ? (សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ)': 'Remove this feature button from the Admin panel? (This cannot be undone)',
  'តើអ្នកពិតជាចង់លុបប៊ូតុងមុខងារនេះចេញពីផ្ទាំង Admin មែនទេ? (សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ': 'Remove this feature button from the Admin panel? (This cannot be undone',
  'តើអ្នកពិតជាចង់លុបឃុំ': 'Are you sure you want to delete commune',
  'តើអ្នកពិតជាចង់លុបភូមិ': 'Are you sure you want to delete village',
  'តើអ្នកពិតជាចង់លុប': 'Are you sure you want to delete',
  'សកម្មភាពនេះនឹងលុបគណនីសមាជិកទាំងអស់ ចេញពីប្រព័ន្ធទាំងស្រុង។ តើអ្នកចង់បន្តទេ?': 'This will permanently delete all member accounts. Continue?',
  'សកម្មភាពនេះនឹងលុបគណនីសមាជិកទាំងអស់ ចេញពីប្រព័ន្ធទាំងស្រុង។ តើអ្នកចង់បន្តទេ': 'This will permanently delete all member accounts. Continue',
  'សកម្មភាពនេះនឹងលុបគណនី': 'This action will delete account',
  'បញ្ជាក់ការលុបសមាជិកទាំងអស់': 'Confirm Delete All Members',
  'បញ្ជាក់ការលុបមុខងារ': 'Confirm Remove Feature',
  'កំពុងដំណើរការលុបសមាជិក...': 'Deleting members...',
  'កំពុងដំណើរការលុបសមាជិក': 'Deleting members',
  'បានលុបគណនីសមាជិកទាំងអស់រួចរាល់': 'All member accounts deleted',
  'បានលុបមុខងារចេញពីផ្ទាំង Admin រួចរាល់': 'Feature removed from Admin panel',
  'បានលុបគណនី': 'Deleted account',
  'បានលុប': 'Deleted',
  'កម្មវិធីរុករករបស់អ្នកមិនគាំទ្រ File System Access API ទេ, កំពុងប្រើប្រាស់របៀបធម្មតា': 'Your browser does not support File System Access API; using standard download',
  'បានរក្សាទុកទិន្នន័យទៅទីតាំងដែលបានជ្រើសរើសជោគជ័យ ✅': 'Data saved to chosen location ✅',
  'មានបញ្ហាក្នុងការរក្សាទុកឯកសារ': 'Error saving file',
  'មិនអាចទាញទិន្នន័យបានទេ': 'Could not download data',
  'កំហុសការបដិសេធ': 'Rejection error',
  'កំហុសក្នុងការអនុម័ត': 'Approval error',
  'កំហុសពីប្រព័ន្ធ': 'System error',
  'បានព្រមលើសំណើររបស់អ្នក។ ទិន្នន័យត្រូវបានបញ្ចូលទៅក្នុងប្រព័ន្ធផ្លូវការ។': 'approved your request. The data has been published.',
  'មិនព្រមលើសំណើររបស់អ្នកទេ។ សំណើរត្រូវបានលុបចោល។': 'rejected your request. It has been removed.',

  // Admin Settings & Regions & Data
  'នៅពេលបើក វានឹងបង្ហាញផ្កាយ និងកាឡាក់ស៊ីមានចលនា Background ខ្មៅនៅលើទំព័រ Gateway': 'When enabled, displays animated stars and galaxy background on the Gateway page',
  'បិទបើកការអនុញ្ញាតអោយអ្នកប្រើប្រាស់ទូទៅអាចឆាតគ្នាបាន': 'Allow or disable chatting for regular users',
  'ប្រព័ន្ធបង្កើនចំនួនអ្នកប្រើប្រាស់ (Boost Users)': 'User Count Boost System (Boost Users)',
  'ប្រព័ន្ធបង្កើនចំនួនអ្នកប្រើប្រាស់ (Boost Users': 'User Count Boost System (Boost Users',
  'មុខងារបង្កើនចំនួនអ្នកប្រើប្រាស់ (Boost)': 'Boost Users feature',
  'មុខងារបង្កើនចំនួនអ្នកប្រើប្រាស់ (Boost': 'Boost Users feature',
  'បើកមុខងារនេះ រាល់ពេលមានអ្នកចូលមើល App ម្តង ចំនួនអ្នកប្រើប្រាស់ក្នុងរបាយការណ៍នឹងកើនឡើងចន្លោះពី ១០ ទៅ ១៥ នាក់។ (បិទ = កើន ១នាក់ធម្មតា)': 'When enabled, each app visit increments the report count by 10–15. (Off = +1 normally)',
  'បើកមុខងារនេះ រាល់ពេលមានអ្នកចូលមើល App ម្តង ចំនួនអ្នកប្រើប្រាស់ក្នុងរបាយការណ៍នឹងកើនឡើងចន្លោះពី ១០ ទៅ ១៥ នាក់។ (បិទ = កើន ១នាក់ធម្មតា': 'When enabled, each app visit increments the report count by 10–15. (Off = +1 normally',
  'លុបមុខងារនេះ (Remove)': 'Remove this feature',
  'លុបមុខងារនេះ (Remove': 'Remove this feature',
  'ប្ដូរពណ៌ផ្ទៃក្រោយទូទៅ (Custom App Background Color)': 'Custom App Background Color',
  'ប្ដូរពណ៌ផ្ទៃក្រោយទូទៅ (Custom App Background Color': 'Custom App Background Color',
  'ជ្រើសរើសពណ៌សម្រាប់ផ្ទៃខាងក្រោយទូទៅរបស់កម្មវិធីនៅលើទូរស័ព្ទដៃ។': 'Choose the default app background color on mobile.',
  'រក្សាទុកផ្ទៃពណ៌ Background ជោគជ័យ': 'Background color saved',
  'បានកំណត់ Theme ថ្មីស្ថាពរ': 'New theme applied',
  'ប្ដូររូបភាពផ្ទៃក្រោយទំព័រស្វាគមន៍ (Gateway Background)': 'Gateway Background Image',
  'ប្ដូររូបភាពផ្ទៃក្រោយទំព័រស្វាគមន៍ (Gateway Background': 'Gateway Background Image',
  'រូបភាពនេះនឹងបង្ហាញនៅលើផ្ទៃខាងក្រោយផ្នែកខាងឆ្វេង (ផ្នែកសរ) នៃទំព័រស្វាគមន៍ដំបូង។': 'This image appears on the light background of the welcome page.',
  'បានប្តូររូបភាព Background ទំព័រស្វាគមន៍ជោគជ័យ ✅': 'Gateway background updated ✅',
  'ប្ដូររូបភាពក្នុងប្រអប់ទិន្នន័យទំព័រដើម (Home Banner Icon)': 'Home Banner Icon',
  'ប្ដូររូបភាពក្នុងប្រអប់ទិន្នន័យទំព័រដើម (Home Banner Icon': 'Home Banner Icon',
  'ប្តូររូបមួកបញ្ចាំងការសិក្សាទៅជារូបភាពផ្សេងដែលអ្នកចង់បាន។': 'Replace the default graduation cap icon with your own image.',
  'បានប្តូររូបភាព Banner ទំព័រដើមជោគជ័យ ✅': 'Home banner icon updated ✅',
  'ប្តូររូបភាព Logo សាលាបានជោគជ័យ ✅': 'School logo updated ✅',
  'បានកំណត់ទៅលំនាំដើមវិញ': 'Reset to default',
  'លំនាំដើម (ស)': 'Default (White)',
  'លំនាំដើម (ស': 'Default (White',
  'បន្ថែមឃុំ និងរក្សាទុកក្នុង Database ជោគជ័យ ✅': 'Commune added and saved ✅',
  'បន្ថែមភូមិ និងរក្សាទុកក្នុង Database ជោគជ័យ ✅': 'Village added and saved ✅',
  'លុបឃុំចេញពី Database ជោគជ័យ ✅': 'Commune deleted ✅',
  'លុបភូមិចេញពី Database ជោគជ័យ ✅': 'Village deleted ✅',
  'ឃុំនេះមានរួចហើយ': 'This commune already exists',
  'ភូមិនេះមានរួចហើយ': 'This village already exists',
  'សូមជ្រើសរើសឃុំ និងវាយឈ្មោះភូមិសិន': 'Please select a commune and enter a village name first',
  'ទិន្នន័យដែលបានអនុម័តសរុប (': 'Total Approved Data (',
  'ទិន្នន័យដែលបានអនុម័តសរុប': 'Total Approved Data',
  '(បានបិទ)': '(Hidden)',
  'បានបិទ': 'Hidden',
  'បិទការបង្ហាញ': 'Hide',
  'បើកបង្ហាញវិញ': 'Show again',
  'បានបិទទិន្នន័យមិនឲ្យបង្ហាញក្នុង App ✅': 'Hidden from app ✅',
  'បានបើកទិន្នន័យឲ្យបង្ហាញក្នុង App វិញ ✅': 'Visible in app again ✅',
  'បន្ថែម (Add)': 'Add',
  'ផ្នែកទី១: ការណែនាំ (Guides -': 'Part 1: Guides (',
  'លុបចេញ': 'Remove',
  'ទីតាំងទេ': 'locations',

  // Admin Live Map
  'អ្នកប្រើសរុប': 'Total Users',
  'មានទីតាំង': 'Located',
  '(មិនស្គាល់អាសយដ្ឋាន)': '(Unknown address)',
  'មិនស្គាល់អាសយដ្ឋាន': 'Unknown address',
  'មិនអាចផ្ទុក Google Maps បានទេ។ សូមពិនិត្យ API key (Maps JavaScript API ត្រូវបានបើក និង Referrer ត្រឹមត្រូវ)។': 'Could not load Google Maps. Check your API key & referrer.',
  'មិនអាចផ្ទុកផែនទីបានទេ។ សូមពិនិត្យការតភ្ជាប់អ៊ីនធឺណិត ហើយព្យាយាមម្តងទៀត។': 'Could not load the map. Please check your internet connection and try again.',
  'ផ្តោតទាំងអស់': 'Fit All',
  'បង្ហាញទាំងអស់': 'Show All',
  'ភាពច្បាស់': 'Accuracy',
  'អាប់ដេត': 'Updated',
  'បើក Google Maps': 'Open Google Maps',
  'បញ្ជីអ្នកប្រើមានទីតាំង': 'Located Users',
  'បញ្ជីទីតាំងអ្នកប្រើប្រាស់': 'User Locations',
  'មិនទាន់មានអ្នកប្រើចែករំលែកទីតាំង GPS ទេ': 'No users have shared GPS location yet',
  'មិនទាន់មានអ្នកប្រើប្រាស់អនុញ្ញាតទីតាំង GPS នៅឡើយទេ': 'No users have allowed GPS location yet',

  // Device Admin & Security Log (New)
  'កត់ត្រាឧបករណ៍ទាំងអស់ដែលបានចូលគណនី Admin ដោយជោគជ័យ (រួមទាំងការវាយលេខសម្ងាត់ត្រូវតែ ១ ដង)។': 'Records every device that successfully logs into Admin (including 1st-try correct logins).',
  'មិនទាន់មានកំណត់ត្រាឧបករណ៍ចូល Admin នៅឡើយទេ': 'No Admin login device records yet',
  'មិនទាន់មានកំណត់ត្រា Device Admin ទេ': 'No Admin device login records yet',
  'វាយត្រូវតែ ១ ដង': '1st Try Login',
  'ឧបករណ៍នេះ': 'This Device',
  'ឧបករណ៍ផ្សេង!': 'Other Device!',
  'ចូលបានសម្រេច': 'Login Success',
  'លើកទី ': 'Attempt #',
  'លើកទី': 'Attempt #',
  'ID ឧបករណ៍': 'Device ID',
  'អេក្រង់': 'Screen',
  'ម៉ោងតំបន់': 'Timezone',
  'តំបន់ម៉ោង': 'Timezone',
  'ប្រភេទ': 'Type',
  'ចូលប្រើ Admin': 'Admin Login',
  'តើអ្នកពិតជាចង់លុបកំណត់ត្រា Device Admin ទាំងអស់មែនទេ?': 'Are you sure you want to clear all Device Admin logs?',
  'សម្អាត Device Admin': 'Clear Device Admin',
  'គណនីឧបករណ៍': 'Device Account',

  // Broadcast / Notifications / Misc remaining UI strings
  '📢 សារថ្មី': '📢 New Message',
  'សារថ្មី': 'New Message',
  'ចុះឈ្មោះថ្មី': 'New Registration',
  'ផ្ញើសារទៅអ្នកប្រើទាំងអស់?': 'Send message to all users?',
  'ផ្ញើសារទៅអ្នកប្រើទាំងអស់': 'Send message to all users',
  'បានផ្ញើសារទៅអ្នកប្រើទាំងអស់ ✅': 'Message sent to all users ✅',
  'បានបើកមុខងារឆាត': 'Chat enabled',
  'បានបិទមុខងារឆាត': 'Chat disabled',
  'មុខងារឆាត': 'Chat feature',
  'នេះមែនទេ?': '?',
  'ដោយសារតែទង្វើរនិងសកម្មភាពអវិជ្ជមានរបស់អ្នកដែលធ្វើឱ្យប៉ះពាល់ដល់ការងាររបស់អ្នកដទៃ ចឹងមិនអាចចូលប្រើបានទេ ប្រសិនបើអ្នកចង់ប្រើត្រូវធ្វើតាមនីតិវិធីដូចខាងក្រោម បើមានលើកទីពីរនោះប្រព័ន្ធនឹងដក web app ចេញពីទូរស័ព្ទដៃរបស់ user និងមិនអាចចូលប្រើបានជារៀងរហូត។': 'Due to negative actions affecting others, your access has been restricted. Please follow the steps below to request access. A second violation will result in permanent removal from the app.',
  'យុវជន VMC': 'VMC Youth',
  'យុវជន': 'Youth',

  // Local Place Names & Common Words
  'បាត់ដំបង': 'Battambang',
  'ភ្នំពេញ': 'Phnom Penh',
  'សៀមរាប': 'Siem Reap',
  'ស្តៅ': 'Sdao',
  'ត្រែង': 'Traeng',
  'ផ្លូវមាស': 'Phlov Meas',
  'អណ្តើកហែប': 'Andaeuk Haeb',
  'រស្មីសង្ហារ': 'Reaksmei Sangha',
  'រស្មីសង្ហា': 'Reaksmei Sangha',
  'បាណង់': 'Banang',
  'ស្នឹង': 'Snoeng',
  'ជាម': 'Cheam',
  'ទឹកសាប': 'Tuek Sab',
  'គីឡូម៉ែត្រ៣៨': 'Km 38',
  'គីឡូ៣៨': 'Km 38',
  'ដង្គត់': 'Dangkot',
  'ស្វាយស': 'Svay Sa',
  'បាណន់': 'Banan',
  'ថ្មគោល': 'Thma Koul',
  'សង្កែ': 'Sangkae',
  'បវេល': 'Bavel',
  'មោងឫស្សី': 'Moung Ruessei',
  'ឯកភ្នំ': 'Aek Phnum',
  'សំឡូត': 'Samlout',
  'សំពៅលូន': 'Sampov Lun',
  'ភ្នំព្រឹក': 'Phnum Proek',
  'កំរៀង': 'Kamrieng',
  'គាស់ក្រឡ': 'Koas Krala',
  'រុក្ខគិរី': 'Rukh Kiri',
  'ខេត្ត': 'Province',
  'មជ្ឈមណ្ឌល': 'Center',
  'ភ្នាក់ងារ': 'Agency',
  'ភ្ញៀវ': 'Guest',
  'ទំនាក់ទំនង': 'Contact',
  'ព័ត៌មានទំនាក់ទំនង': 'Contact info',
  'លេខទូរស័ព្ទ': 'Phone',
  'លេខសម្ងាត់': 'Password',
  'ទិន្នន័យ': 'Data',
  'ទីតាំង': 'Location',
  'រូបភាព': 'Image',
  'ស្វែងរក': 'Search',
  'តាមដាន': 'Track',
  'បើក': 'Open',
  'បាន': 'Done',
  'មិត្ត': 'Friend',
  'ខែ': 'Month',
  'ឆ្នាំ': 'Year',
  'ថ្ងៃ': 'Day',
  'ម៉ោង': 'Hour',
  'នាទី': 'min',
  'ដង': 'views',
  'នាក់': 'users',
  'ជោគជ័យ': 'success',
  'មានបញ្ហា': 'Error',
  'រួចរាល់': 'Done',
  'ចូល': 'Open',
  'មែនទេ': '?',
  'ដែរឬទេ': '?',
  'ទេ': '',
  '។ល។': 'etc.',
};

const KH_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
const convertKhmerDigits = (str) =>
  String(str).replace(/[០-៩]/g, (d) => String(KH_DIGITS.indexOf(d))).replace(/។/g, '.');
// Safe string casting utility to prevent null-pointers
export function safeStr(val, fallback = '') {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) return val.map(v => safeStr(v, fallback)).join(', ');
  return fallback;
}

// Inline custom SVG Icons
const MapSvgIcon = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
    <line x1="9" y1="3" x2="9" y2="18" />
    <line x1="15" y1="6" x2="15" y2="21" />
  </svg>
);

const ImageSvgIcon = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);

// Shared unlocked AudioContext and Messenger-style Web App Icon badge helpers
let sharedAudioCtx = null;
let lastPingTimestamp = 0;
const getUnlockedAudioCtx = () => {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') sharedAudioCtx = new C();
  if (sharedAudioCtx.state === 'suspended' || sharedAudioCtx.state === 'interrupted') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
};
if (typeof window !== 'undefined') {
  const _unlockAudio = () => {
    try {
      const ctx = getUnlockedAudioCtx();
      if (ctx && ctx.state === 'running') return;
    } catch {}
  };
  ['touchstart', 'pointerdown', 'click', 'keydown'].forEach(ev =>
    window.addEventListener(ev, _unlockAudio, { passive: true })
  );
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') _unlockAudio();
  });
}

// High-fidelity standard audio context notifier ("Ping" sound)
const playPingSound = () => {
  try {
    const nowMs = Date.now();
    if (nowMs - lastPingTimestamp < 350) return;
    lastPingTimestamp = nowMs;

    const ctx = getUnlockedAudioCtx();
    if (!ctx) return;

    const triggerTones = () => {
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, ctx.currentTime);
      osc1.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + 0.08);
      gain1.gain.setValueAtTime(0.22, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      osc1.start();
      osc1.stop(ctx.currentTime + 0.16);

      setTimeout(() => {
        try {
          const osc2 = ctx.createOscillator();
          const gain2 = ctx.createGain();
          osc2.connect(gain2);
          gain2.connect(ctx.destination);
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(1150, ctx.currentTime);
          osc2.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.09);
          gain2.gain.setValueAtTime(0.25, ctx.currentTime);
          gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
          osc2.start();
          osc2.stop(ctx.currentTime + 0.22);
        } catch (e) {}
      }, 100);
    };

    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume().then(triggerTones).catch(() => {});
    } else {
      triggerTones();
    }
  } catch (e) {}
};

// Draw Messenger-style red notification badge onto Web App icon (favicon) & title
const BASE_APP_TITLE = 'វិទ្យាល័យស្តៅសន្តិភាព - ប្រព័ន្ធទិន្នន័យភូមិ-ឃុំ';
const BASE_APP_TITLE_EN = 'Sdao Santepheap High School - Village-Commune Data System';
const updateWebAppIconBadge = (count, logoUrl) => {
  try {
    const isEn = typeof localStorage !== 'undefined' && localStorage.getItem('tp_app_lang') === 'en';
    const baseTitle = isEn ? BASE_APP_TITLE_EN : BASE_APP_TITLE;
    document.title = count > 0 ? `(${count}) ${baseTitle}` : baseTitle;

    const applyLinkIcon = (rels, dataUrl) => {
      rels.forEach(relType => {
        let link = document.querySelector(`link[rel="${relType}"]`);
        if (!link) {
          link = document.createElement('link');
          link.rel = relType;
          document.head.appendChild(link);
        }
        link.type = 'image/png';
        link.href = dataUrl;
      });
    };

    const drawRoundedRectPath = (ctx, x, y, w, h, r) => {
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, w, h, r);
      } else {
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
      }
    };

    const drawBadge = (ctx, size) => {
      if (count <= 0) return;
      const scale = size / 64;
      const label = count > 99 ? '99+' : String(count);
      const radius = (label.length > 2 ? 17 : 15) * scale;
      const cx = size - radius - 2 * scale;
      const cy = radius + 2 * scale;

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#EF4444';
      ctx.fill();
      ctx.lineWidth = 3 * scale;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      const fontSize = (label.length > 2 ? 13 : label.length > 1 ? 16 : 18) * scale;
      ctx.font = `900 ${fontSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, cy + 1 * scale);
    };

    const renderIconSet = (imgOrNull) => {
      // 1) Crisp 64x64 browser favicon
      const favCanvas = document.createElement('canvas');
      favCanvas.width = 64;
      favCanvas.height = 64;
      const fCtx = favCanvas.getContext('2d');
      if (fCtx) {
        fCtx.imageSmoothingEnabled = true;
        fCtx.imageSmoothingQuality = 'high';
        if (imgOrNull) {
          fCtx.save();
          drawRoundedRectPath(fCtx, 2, 2, 60, 60, 14);
          fCtx.clip();
          fCtx.drawImage(imgOrNull, 2, 2, 60, 60);
          fCtx.restore();
        } else {
          fCtx.fillStyle = '#0F2B5C';
          drawRoundedRectPath(fCtx, 2, 2, 60, 60, 14);
          fCtx.fill();
          fCtx.fillStyle = '#38BDF8';
          fCtx.font = 'bold 28px sans-serif';
          fCtx.textAlign = 'center';
          fCtx.textBaseline = 'middle';
          fCtx.fillText('ស', 32, 34);
        }
        drawBadge(fCtx, 64);
        applyLinkIcon(['icon', 'shortcut icon'], favCanvas.toDataURL('image/png'));
      }

      // 2) High-res 256x256 full-bleed square apple-touch-icon (prevents iOS Home Screen blur)
      const appleCanvas = document.createElement('canvas');
      appleCanvas.width = 256;
      appleCanvas.height = 256;
      const aCtx = appleCanvas.getContext('2d');
      if (aCtx) {
        aCtx.imageSmoothingEnabled = true;
        aCtx.imageSmoothingQuality = 'high';
        if (imgOrNull) {
          aCtx.fillStyle = '#FFFFFF';
          aCtx.fillRect(0, 0, 256, 256);
          aCtx.drawImage(imgOrNull, 0, 0, 256, 256);
        } else {
          aCtx.fillStyle = '#0F2B5C';
          aCtx.fillRect(0, 0, 256, 256);
          aCtx.fillStyle = '#38BDF8';
          aCtx.font = 'bold 112px sans-serif';
          aCtx.textAlign = 'center';
          aCtx.textBaseline = 'middle';
          aCtx.fillText('ស', 128, 136);
        }
        applyLinkIcon(['apple-touch-icon'], appleCanvas.toDataURL('image/png'));
      }
    };

    if (logoUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          renderIconSet(img);
        } catch (err) {
          renderIconSet(null);
        }
      };
      img.onerror = () => renderIconSet(null);
      img.src = logoUrl;
    } else {
      renderIconSet(null);
    }
  } catch (e) {}
};

// Calculate geodesic distance between coordinates using the Haversine formula
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  const R = 6371; 
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(2));
};


// SHA-256 Password hashing mechanism
const hashPasswordPureJS = (s) => {
  const rotateRight = (n, x) => (x >>> n) | (x << (32 - n));
  const words = [];
  const strLen = s.length;
  for (let i = 0; i < strLen * 8; i += 8) {
    words[i >> 5] |= (s.charCodeAt(i / 8) & 255) << (24 - i % 32);
  }
  words[strLen >> 2] |= 128 << (24 - (strLen % 4) * 8);
  const blocks = ((strLen + 8) >> 6) + 1;
  const wordsLen = blocks * 16;
  while (words.length < wordsLen) words.push(0);
  words[wordsLen - 1] = strLen * 8;

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  let H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  for (let i = 0; i < words.length; i += 16) {
    const w = new Array(64);
    for (let t = 0; t < 16; t++) w[t] = words[i + t];
    for (let t = 16; t < 64; t++) {
      const s0 = rotateRight(7, w[t - 15]) ^ rotateRight(18, w[t - 15]) ^ (w[t - 15] >>> 3);
      const s1 = rotateRight(17, w[t - 2]) ^ rotateRight(19, w[t - 2]) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = rotateRight(6, e) ^ rotateRight(11, e) ^ rotateRight(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + w[t]) | 0;
      const S0 = rotateRight(2, a) ^ rotateRight(13, a) ^ rotateRight(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    H[0] = (H[0] + a) | 0;
    H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0;
    H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0;
    H[7] = (H[7] + h) | 0;
  }

  return H.map(h => {
    const hex = (h >>> 0).toString(16);
    return '00000000'.substring(hex.length) + hex;
  }).join('');
};

const hashPassword = async (string) => {
  return hashPasswordPureJS(string);
};

// Secure password verification method avoiding raw plain-text storage
const verifyAdminPassword = async (inputPwd) => {
  try {
    const expectedHash = "a99b16c162b84ac06fee88eba49fa43ab305a56ef9d71469173c1fa45555040d";
    const inputHash = await hashPassword(inputPwd);
    return expectedHash === inputHash;
  } catch(e) {
    return false;
  }
};

const getClientIP = async () => {
    try {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), 3500) : null;
        const res = await fetch('https://api.ipify.org?format=json', controller ? { signal: controller.signal } : undefined);
        if (timer) clearTimeout(timer);
        const data = await res.json();
        return data.ip || 'Unknown IP';
    } catch (e) { return 'Unknown IP'; }
};

const getDeviceInfo = () => (navigator.userAgent || 'Unknown Device').substring(0, 120);

const getDetailedDeviceInfo = (deviceId = '') => {
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
  let os = 'Unknown OS';
  let model = 'Unknown Device';
  let deviceType = 'Desktop';

  const isIPad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  if (/iPhone/.test(ua)) {
    const m = ua.match(/iPhone OS ([\d_]+)/);
    os = m ? `iOS ${m[1].replace(/_/g, '.')}` : 'iOS';
    model = 'iPhone';
    deviceType = 'Mobile';
  } else if (isIPad) {
    const m = ua.match(/OS ([\d_]+)/);
    os = m ? `iPadOS ${m[1].replace(/_/g, '.')}` : 'iPadOS';
    model = 'iPad';
    deviceType = 'Tablet';
  } else if (/Android/i.test(ua)) {
    const mv = ua.match(/Android\s+([\d.]+)/i);
    os = mv ? `Android ${mv[1]}` : 'Android';
    const mm = ua.match(/Android[^;]*;\s*([^;)]+?)(?:\s+Build\/|[;)])/i);
    model = mm && mm[1] ? mm[1].trim() : 'Android Phone';
    deviceType = /Mobile/i.test(ua) ? 'Mobile' : 'Tablet';
  } else if (/Windows NT/i.test(ua)) {
    os = 'Windows';
    model = 'Windows PC';
  } else if (/Mac OS X/i.test(ua)) {
    const m = ua.match(/Mac OS X ([\d_]+)/);
    os = m ? `macOS ${m[1].replace(/_/g, '.')}` : 'macOS';
    model = 'Mac';
  } else if (/Linux/i.test(ua)) {
    os = 'Linux';
    model = 'Linux PC';
  }

  let browser = 'Browser';
  if (/FBAN|FBAV/i.test(ua)) browser = 'Facebook In-App';
  else if (/Telegram/i.test(ua)) browser = 'Telegram In-App';
  else if (/EdgA?|EdgiOS/i.test(ua)) browser = 'Edge';
  else if (/CriOS|Chrome/i.test(ua) && !/OPR|Edg/i.test(ua)) browser = 'Chrome';
  else if (/FxiOS|Firefox/i.test(ua)) browser = 'Firefox';
  else if (/Safari/i.test(ua)) browser = 'Safari';

  const isPWA = typeof window !== 'undefined' && (
    window.navigator.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches
  );
  const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
  const screenStr = (typeof window !== 'undefined' && window.screen)
    ? `${window.screen.width}x${window.screen.height} @${dpr}x`
    : 'Unknown';
  let timezone = 'Unknown';
  try { timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown'; } catch {}
  const resolvedId = deviceId || (typeof localStorage !== 'undefined' ? localStorage.getItem('tp_cambodia_device_id') : '') || 'unknown_device';

  return {
    deviceId: resolvedId,
    deviceName: `${model} • ${os} • ${browser}`,
    model,
    os,
    browser,
    deviceType,
    isPWA: Boolean(isPWA),
    screen: screenStr,
    platform: navigator.platform || 'Unknown',
    language: navigator.language || 'Unknown',
    timezone,
    cores: navigator.hardwareConcurrency || null,
    userAgent: ua.substring(0, 320),
  };
};

// Persistent GPS permission & cached coordinates helpers (prevents repeated prompts on return visits)
const GPS_PERM_KEY = 'tp_gps_permission';
const GPS_CACHE_KEY = 'tp_gps_last_coords';
const readCachedGps = () => {
  try {
    const raw = localStorage.getItem(GPS_CACHE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))) {
      return {
        lat: Number(p.lat),
        lng: Number(p.lng),
        accuracy: Number.isFinite(Number(p.accuracy)) ? Number(p.accuracy) : null,
        updatedAt: Number(p.updatedAt) || Date.now(),
      };
    }
  } catch {}
  return null;
};
const saveCachedGps = (coords) => {
  try {
    if (!coords || !Number.isFinite(Number(coords.lat)) || !Number.isFinite(Number(coords.lng))) return;
    localStorage.setItem(GPS_PERM_KEY, 'granted');
    localStorage.setItem(GPS_CACHE_KEY, JSON.stringify({
      lat: Number(coords.lat),
      lng: Number(coords.lng),
      accuracy: Number.isFinite(Number(coords.accuracy)) ? Math.round(Number(coords.accuracy)) : null,
      updatedAt: Number(coords.updatedAt) || Date.now(),
    }));
  } catch {}
};
const queryGpsPermission = async () => {
  try {
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      const res = await navigator.permissions.query({ name: 'geolocation' });
      if (res && res.state) return res.state; // 'granted' | 'denied' | 'prompt'
    }
  } catch {}
  return 'unknown';
};
const isSlowConnection = () => {
  try {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!conn) return false;
    return Boolean(conn.saveData) || ['slow-2g', '2g', '3g'].includes(conn.effectiveType);
  } catch { return false; }
};

// Detect Cambodian telecom operator for better UX
const getTelecomOperator = (phone) => {
  const clean = String(phone || '').replace(/\D/g, '');
  const prefix = clean.startsWith('855') ? '0' + clean.slice(3, 5) : clean.slice(0, 3);
  const smartPrefixes = ['010', '015', '016', '069', '070', '081', '086', '087', '093', '096', '098'];
  const cellcardPrefixes = ['011', '012', '014', '017', '061', '076', '077', '078', '079', '085', '089', '092', '095', '099'];
  const metfonePrefixes = ['031', '060', '066', '067', '068', '071', '088', '090', '097'];
  if (smartPrefixes.includes(prefix)) return { name: 'Smart', color: 'bg-emerald-500 text-white' };
  if (cellcardPrefixes.includes(prefix)) return { name: 'Cellcard', color: 'bg-amber-500 text-white' };
  if (metfonePrefixes.includes(prefix)) return { name: 'Metfone', color: 'bg-rose-500 text-white' };
  return { name: 'ទូរស័ព្ទ', color: 'bg-sky-600 text-white' };
};

// Safely parses phone/contact structure from location items with multi-number support
const parseContactsList = (location) => {
  if (!location) return [];
  let rawList = [];
  if (location.contacts && Array.isArray(location.contacts) && location.contacts.length > 0) {
    rawList = location.contacts;
  } else if (location.phone) {
    rawList = [{ name: location.role || 'សមាជិក', phone: location.phone }];
  }

  const map = new Map();
  rawList.forEach((c) => {
    if (!c) return;
    const name = safeStr(c.name || c.role || 'ទំនាក់ទំនង').trim();
    let phoneArr = [];
    if (Array.isArray(c.phones) && c.phones.length > 0) {
      phoneArr = c.phones.map(p => safeStr(p).trim()).filter(Boolean);
    } else if (c.phone) {
      phoneArr = String(c.phone).split(/[\n,;/]+/).map(p => p.trim()).filter(Boolean);
    }

    if (map.has(name)) {
      const existing = map.get(name);
      phoneArr.forEach(p => {
        if (!existing.phones.includes(p)) existing.phones.push(p);
      });
      existing.phone = existing.phones[0] || '';
    } else {
      map.set(name, {
        name,
        phones: phoneArr.length > 0 ? phoneArr : (c.phone ? [String(c.phone).trim()] : []),
        phone: phoneArr[0] || c.phone || ''
      });
    }
  });

  return Array.from(map.values());
};

const firebaseConfig = {
  apiKey: "AIzaSyBq_1YKH4Hf4M65qMHirvWCD_-tyqCDz5E",
  authDomain: "ramit-7e364.firebaseapp.com",
  projectId: "ramit-7e364",
  storageBucket: "ramit-7e364.firebasestorage.app",
  messagingSenderId: "1036691345731",
  appId: "1:1036691345731:web:df8121852c6137e3b35ff6"
};

let app, auth, db;
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  try {
    db = initializeFirestore(app, {
      localCache: memoryLocalCache(),
      experimentalAutoDetectLongPolling: true,
    });
  } catch (initErr) {
    db = getFirestore(app);
  }
} catch (configError) {
  try {
    db = getFirestore(app);
  } catch (err) {}
}

const appId = 'ramit-7e364';

let _authSignInPromise = null;
const ensureFirebaseAuth = async () => {
  if (!auth) return null;
  if (auth.currentUser) return auth.currentUser;
  if (!_authSignInPromise) {
    _authSignInPromise = signInAnonymously(auth)
      .then((cred) => cred?.user || auth.currentUser || null)
      .catch(() => auth.currentUser || null)
      .finally(() => { _authSignInPromise = null; });
  }
  return _authSignInPromise;
};

const injectStyles = () => {
  if (typeof document !== 'undefined' && !document.getElementById('khmer-google-fonts')) {
    const fontLink = document.createElement('link');
    fontLink.id = 'khmer-google-fonts';
    fontLink.rel = 'stylesheet';
    fontLink.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Khmer:wght@300;400;500;600;700;800;900&family=Montserrat:wght@800&family=Moul&display=swap';
    document.head.appendChild(fontLink);
  }
  const styleId = 'khmer-app-styles';
  let styleEl = document.getElementById(styleId);
  if (!styleEl) { 
    styleEl = document.createElement('style'); 
    styleEl.id = styleId; 
    document.head.appendChild(styleEl); 
  }
  styleEl.innerHTML = `
   :root { 
  --font-khmer: 'Noto Sans Khmer', sans-serif; 
  --theme-dark-blue: #0F2B5C; 
  --theme-blue: #0ea5e9; 
}
* { 
  -webkit-tap-highlight-color: transparent; 
  box-sizing: border-box; 
}

html {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  background-color: #ffffff;
  color-scheme: light only;
  overscroll-behavior-y: none;
}
body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  min-height: 100%;
  overflow: hidden;
  background-color: #ffffff;
  font-family: var(--font-khmer);
}
#root {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.bottom-nav-btn,
.bottom-nav-btn:hover,
.bottom-nav-btn:focus,
.bottom-nav-btn:focus-visible,
.bottom-nav-btn:active {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  border: 0 !important;
  box-shadow: none !important;
  outline: none !important;
  -webkit-appearance: none !important;
  appearance: none !important;
  -webkit-tap-highlight-color: transparent !important;
}
.font-khmer { 
  font-family: var(--font-khmer); 
  line-height: 1.65;
}
.font-khmer-muol {
  font-family: 'Moul', 'Khmer OS Muol Light', cursive;
  font-weight: normal;
}
.font-logo { font-family: 'Montserrat', sans-serif; }

input, textarea, select { 
  font-size: 16px !important; 
  outline: none; 
  touch-action: manipulation;
}
button, a, [role="button"] {
  touch-action: manipulation;
} 

.hide-scrollbar::-webkit-scrollbar { display: none; }
.hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

/* 💡 ២. កែសម្រួល Fallback ពី 20px មក 0px វិញ ដើម្បីកុំឱ្យរុញលូតខ្លាំងពេក */
.pb-safe { padding-bottom: env(safe-area-inset-bottom, 0px) !important; }
.pt-safe { padding-top: max(env(safe-area-inset-top), 0px); }

.pb-nav { padding-bottom: calc(34px + env(safe-area-inset-bottom, 0.35px)); }

.btn-gradient {
   background: linear-gradient(135deg, #0F2B5C, #1e3a8a);
   box-shadow: 0 4px 12px rgba(15, 43, 92, 0.22);
   color: white; border: none; transition: transform 0.2s, box-shadow 0.2s;
}
.btn-gradient:active { transform: scale(0.96); box-shadow: 0 2px 8px rgba(15, 43, 92, 0.12); }

.premium-card {
   background: white; border-radius: 14px; box-shadow: 0 3px 10px rgba(0,0,0,0.03); border: 1px solid rgba(226, 232, 240, 0.75);
}

.telegram-bg {
   background-color: #f1f5f9;
}

    .audio-waveform-bar {
        width: 3px;
        border-radius: 3px;
        transition: height 0.1s ease, background-color 0.2s ease;
    }
    
    .toggle-checkbox:checked { right: 0; border-color: #10b981; }
    .toggle-checkbox:checked + .toggle-label { background-color: #10b981; }

@keyframes bell-ring{0%,100%{transform:rotate(0)}15%{transform:rotate(14deg)}30%{transform:rotate(-12deg)}45%{transform:rotate(8deg)}60%{transform:rotate(-4deg)}}
.bell-ring{animation:bell-ring 1.2s ease-in-out infinite;transform-origin:top center}

/* Solid >=12px top anchor strip required by iOS 26 WebKit to suppress progressive status-bar blur */
.ios-pwa-bar-fix {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: env(safe-area-inset-top, 0px);
  min-height: 12px;
  background-color: #ffffff;
  z-index: 45;
  pointer-events: none;
}
/* Keep TopHeader & ChatView header crisp with balanced spacing right below the status bar */
.top-app-header,
.chat-top-header {
  background-color: #ffffff !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
@media (display-mode: standalone) and (max-width: 767px) {
  .top-app-header,
  .chat-top-header {
    padding-top: calc(env(safe-area-inset-top, 0px) + 12px) !important;
  }
}
@media (max-width: 767px) {
  html.is-ios-standalone .top-app-header,
  html.is-ios-standalone .chat-top-header {
    padding-top: calc(env(safe-area-inset-top, 0px) + 12px) !important;
  }
  html.is-ios-mobile:not(.is-ios-standalone) .top-app-header,
  html.is-ios-mobile:not(.is-ios-standalone) .chat-top-header {
    padding-top: calc(env(safe-area-inset-top, 0px) + 10px) !important;
  }
}

  `;
};

// EXECUTE IMMEDIATELY: ការពារកុំឲ្យបាត់ Style លោតញាក់ពេលចូលដំបូង (Prevent FOUC)
injectStyles();
// Generic system confirmation popup
const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/55 px-4 animate-in fade-in duration-150 pointer-events-auto font-khmer">
      <div className="bg-white rounded-[20px] shadow-2xl p-6 w-full max-w-sm animate-in zoom-in-95 border border-slate-100">
        <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center mb-4.5 mx-auto border border-rose-100">
          <ShieldAlert className="w-6 h-6 text-rose-500" />
        </div>
        <h3 className="text-[16px] font-black text-center text-slate-800 mb-2 leading-normal">{safeStr(title)}</h3>
        <p className="text-[13.5px] text-center text-slate-500 mb-6 leading-relaxed font-medium">{safeStr(message)}</p>
        <div className="flex gap-2.5">
          <button onClick={onCancel} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-[13.5px] active:scale-95 transition-all">បដិសេធ</button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl font-black text-[13.5px] bg-[#0F2B5C] text-white shadow-md active:scale-95 transition-all">ព្រម</button>
        </div>
      </div>
    </div>
  );
};

// Default database settings for Region filtering
const DEFAULT_REGIONS = {
  "រតនមណ្ឌល": {
    "ស្តៅ": ["ស្តៅ", "បាណង់", "ស្នឹង"],
    "ត្រែង": ["ត្រែង", "គីឡូម៉ែត្រ៣៨", "ជាម"],
    "ផ្លូវមាស": ["ផ្លូវមាស", "ទឹកសាប"]
  }
};

// Simple anti-abuse text analysis tool
const containsAbuse = (text) => {
  const badWords = ["troll", "fuck", "bad", "spam", "scam", "អាខ្លៅ", "អាឆ្កែ", "ចោរ", "ល្ងង់", "ឡប់", "ឆ្កួត"];
  return badWords.some(word => safeStr(text).toLowerCase().includes(word));
};

// High-performance canvas galaxy rendering
const StarryGalaxyCanvas = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array(60).fill().map(() => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 1.5 + 0.3,
        alpha: Math.random(),
        speed: Math.random() * 0.02 + 0.005
    }));

    const animate = () => {
      ctx.fillStyle = '#090d16'; 
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      stars.forEach(star => {
        star.alpha += star.speed;
        if (star.alpha > 1 || star.alpha < 0) star.speed *= -1;
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.1, star.alpha)})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });

      animationId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
};

// Leaflet router drawing component
const LocationRouteMap = ({ senderCoords, receiverCoords }) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [localReceiver, setLocalReceiver] = useState(receiverCoords);
  const [computedDist, setComputedDist] = useState(0);

  useEffect(() => {
    if (receiverCoords) {
      setLocalReceiver(receiverCoords);
    } else {
      const cached = readCachedGps();
      if (cached) {
        setLocalReceiver({ lat: cached.lat, lng: cached.lng });
      }
      (async () => {
        if (!navigator.geolocation) {
          if (!cached) setLocalReceiver({ lat: 13.3622, lng: 103.8590 });
          return;
        }
        const perm = await queryGpsPermission();
        const savedPerm = localStorage.getItem(GPS_PERM_KEY);
        if (perm === 'denied' || (perm === 'prompt' && savedPerm === 'granted' && cached)) {
          if (!cached) setLocalReceiver({ lat: 13.3622, lng: 103.8590 });
          return;
        }
        if (perm === 'granted' || !cached) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const c = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
              saveCachedGps(c);
              setLocalReceiver({ lat: c.lat, lng: c.lng });
            },
            () => {
              if (!cached) setLocalReceiver({ lat: 13.3622, lng: 103.8590 });
            },
            { enableHighAccuracy: true, timeout: 6000, maximumAge: 15000 }
          );
        }
      })();
    }
  }, [receiverCoords]);

  useEffect(() => {
    if (!senderCoords || !localReceiver) return;
    const dist = calculateDistance(senderCoords.lat, senderCoords.lng, localReceiver.lat, localReceiver.lng);
    setComputedDist(dist);
  }, [senderCoords, localReceiver]);

  useEffect(() => {
    if (!senderCoords || !localReceiver || !mapContainerRef.current) return;

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    document.head.appendChild(script);

    script.onload = () => {
      const L = window.L;
      if (!L || !mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
      }

      const map = L.map(mapContainerRef.current, {
        zoomControl: false,
        attributionControl: false
      }).setView([senderCoords.lat, senderCoords.lng], 12);
      mapInstanceRef.current = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

      const senderIcon = L.divIcon({
        html: `<div class="w-8 h-8 bg-rose-600 rounded-full border-2 border-white flex items-center justify-center text-white shadow-lg animate-bounce"><span class="text-[10px] font-black">A</span></div>`,
        className: '',
        iconSize: [32, 32]
      });

      const receiverIcon = L.divIcon({
        html: `<div class="w-8 h-8 bg-slate-900 rounded-full border-2 border-white flex items-center justify-center text-white shadow-lg"><span class="text-[10px] font-black">B</span></div>`,
        className: '',
        iconSize: [32, 32]
      });

      L.marker([senderCoords.lat, senderCoords.lng], { icon: senderIcon }).addTo(map);
      L.marker([localReceiver.lat, localReceiver.lng], { icon: receiverIcon }).addTo(map);

      // Connect route A and B with a high-visibility green line
      const polyline = L.polyline([
        [senderCoords.lat, senderCoords.lng],
        [localReceiver.lat, localReceiver.lng]
      ], {
        color: '#10B981',
        weight: 4,
        dashArray: '6, 8',
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);

      map.fitBounds(polyline.getBounds(), { padding: [35, 35] });
    };

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [senderCoords, localReceiver]);

  return (
    <div className="w-full space-y-2 font-khmer">
      <div className="flex justify-between items-center bg-emerald-50 border border-emerald-100 px-3.5 py-2.5 rounded-xl text-[12px] text-emerald-800 font-bold">
         <span className="flex items-center gap-1">📍 គណនាចម្ងាយសរុប (A → B)</span>
         <span className="bg-emerald-500 text-white px-2.5 py-1 rounded-lg font-black">
           {computedDist < 1 ? `${Math.round(computedDist * 1000)} m` : `${computedDist} KM`}
         </span>
      </div>
      <div ref={mapContainerRef} className="w-full h-44 rounded-xl overflow-hidden border border-slate-200 shadow-inner z-0 relative" />
    </div>
  );
};

const HowToUseModal = ({ onClose, data }) => {
  const [activeTab, setActiveTab] = useState('guide'); 

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-4 pointer-events-auto font-khmer">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col h-[75vh] md:h-[600px] border border-slate-200 animate-in zoom-in-95">
        <div className="p-3 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
          <h2 className="text-[14px] font-black text-[#0F2B5C] flex items-center gap-1.5"><Info className="w-4 h-4 text-[#38BDF8]"/> របៀបប្រើប្រាស់ Web App</h2>
          <button onClick={onClose} className="p-1.5 bg-white shadow-sm border border-slate-200 rounded-full text-slate-500 hover:text-rose-500 transition-colors"><X className="w-4 h-4"/></button>
        </div>
        
        <div className="flex bg-slate-100 p-1.5 border-b border-slate-200 shrink-0">
           <button onClick={() => setActiveTab('guide')} className={`flex-1 py-2 rounded-lg text-[12px] font-black transition-all ${activeTab === 'guide' ? 'bg-[#0F2B5C] text-white shadow-sm' : 'text-slate-500 hover:bg-slate-200'}`}>មើលការណែនាំ</button>
           <button onClick={() => setActiveTab('video')} className={`flex-1 py-2 rounded-lg text-[12px] font-black transition-all ${activeTab === 'video' ? 'bg-[#0F2B5C] text-white shadow-sm' : 'text-slate-500 hover:bg-slate-200'}`}>មើលជា Video</button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 hide-scrollbar bg-white">
            {activeTab === 'guide' ? (
                (!data || !data.guides || data.guides.length === 0) ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <Info className="w-10 h-10 text-slate-300 mb-2"/>
                        <p className="text-[13px] font-bold text-slate-500">កំពុងអភិវឌ្ឍ</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {data.guides.map((g, idx) => (
                            <div key={idx} className="space-y-2">
                                {g.title && <h3 className="font-black text-[14px] text-[#0F2B5C]">{idx + 1}. {g.title}</h3>}
                                {g.text && <p className="text-[13px] text-slate-600 leading-relaxed whitespace-pre-wrap">{g.text}</p>}
                                {g.image && <img src={g.image} alt="Guide" className="w-full rounded-xl border border-slate-200 shadow-sm mt-2" />}
                            </div>
                        ))}
                    </div>
                )
            ) : (
                (!data || !data.videoUrl) ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <Play className="w-10 h-10 text-slate-300 mb-2"/>
                        <p className="text-[13px] font-bold text-slate-500">កំពុងអភិវឌ្ឍ</p>
                    </div>
                ) : (
                    <div className="w-full flex flex-col gap-2">
                        <div className="w-full min-h-[260px] aspect-video rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-black flex items-center justify-center relative">
                        {(() => {
                             const url = String(data.videoUrl || '').trim();
                             if (!url) return null;
                             
                             // 1. Direct video files (MP4, WEBM, MOV, OGG)
                             if (/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url)) {
                                 return (
                                     <video 
                                         src={url} 
                                         controls 
                                         playsInline 
                                         className="w-full h-full object-contain"
                                     />
                                 );
                             }

                             // 2. YouTube (Support shorts, live, watch?v=, youtu.be, embed)
                             const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([a-zA-Z0-9_-]{11})/);
                             if (ytMatch && ytMatch[1]) {
                                 return (
                                     <iframe 
                                         width="100%" 
                                         height="100%" 
                                         src={`https://www.youtube.com/embed/${ytMatch[1]}?autoplay=0&rel=0`} 
                                         title="YouTube Video Player" 
                                         frameBorder="0" 
                                         style={{ position: 'absolute', top: 0, left: 0 }}
                                         allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                                         allowFullScreen>
                                     </iframe>
                                 );
                             }

                             // 3. Google Drive preview video
                             const gdMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
                             if (gdMatch && gdMatch[1]) {
                                 return (
                                     <iframe 
                                         src={`https://drive.google.com/file/d/${gdMatch[1]}/preview`} 
                                         width="100%" 
                                         height="100%" 
                                         style={{ position: 'absolute', top: 0, left: 0, border: 'none' }}
                                         allow="autoplay"
                                         allowFullScreen>
                                     </iframe>
                                 );
                             }

                             // 4. Facebook Video
                             if (url.includes('facebook.com') || url.includes('fb.watch') || url.includes('fb.gg')) {
                                 const cleanUrl = url.replace('m.facebook.com', 'www.facebook.com');
                                 return (
                                     <iframe 
                                         src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(cleanUrl)}&show_text=false&width=auto`} 
                                         width="100%" 
                                         height="100%" 
                                         style={{ border: 'none', overflow: 'hidden', position: 'absolute', top: 0, left: 0 }} 
                                         scrolling="no" 
                                         frameBorder="0" 
                                         allowFullScreen={true} 
                                         allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                                     ></iframe>
                                 );
                             }

                             // 5. Fallback standard iframe
                             return (
                                 <iframe 
                                     width="100%" 
                                     height="100%" 
                                     src={url} 
                                     title="Video player" 
                                     frameBorder="0" 
                                     style={{ position: 'absolute', top: 0, left: 0 }}
                                     allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                                     allowFullScreen>
                                 </iframe>
                             );
                        })()}
                        </div>
                        <a 
                            href={data.videoUrl} 
                            target="_blank" 
                            rel="noreferrer"
                            className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold text-center block transition active:scale-95 border border-slate-200"
                        >
                            🌐 បើកមើលវីដេអូដោយផ្ទាល់ (Open Video Link)
                        </a>
                    </div>
                )
            )}
        </div>
      </div>
    </div>
  );
};

// Multi-contact Phone Dial Picker Modal
const CallPickerModal = ({ isOpen, title, contacts, onClose, onSelectCall }) => {
  if (!isOpen || !contacts || contacts.length === 0) return null;
  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm px-0 pointer-events-auto font-khmer">
      <div className="bg-white rounded-t-[24px] shadow-2xl p-5 w-full max-w-md animate-in slide-in-from-bottom duration-300 border-t border-slate-200">
        <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto mb-4"></div>
        <div className="flex justify-between items-center mb-5">
          <div>
            <h3 className="text-[14px] font-black text-slate-800 leading-tight">ជ្រើសរើសប្រព័ន្ធ / លេខទូរស័ព្ទ</h3>
            <p className="text-[12px] text-slate-400 font-bold mt-1">{safeStr(title)}</p>
          </div>
          <button onClick={onClose} className="p-2 bg-slate-50 border border-slate-200 text-slate-500 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-2.5 max-h-[45vh] overflow-y-auto hide-scrollbar pb-safe">
          {contacts.map((contact, idx) => {
            const op = getTelecomOperator(contact.phone);
            return (
              <a 
                key={idx} 
                href={`tel:${contact.phone}`} 
                onClick={() => {
                  if (onSelectCall) onSelectCall(contact.name, contact.phone);
                  onClose();
                }}
                className="flex items-center justify-between p-3.5 hover:bg-emerald-50 border border-slate-100 bg-slate-50/50 rounded-xl cursor-pointer transition-all active:scale-95 group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                       <h4 className="font-black text-[13px] text-slate-800">{safeStr(contact.name)}</h4>
                       <span className={`text-[9px] px-1.5 py-0.5 rounded font-black ${op.color}`}>{op.name}</span>
                    </div>
                    <p className="text-[13px] text-slate-700 font-bold tracking-wider mt-0.5">{safeStr(contact.phone)}</p>
                  </div>
                </div>
                <div className="bg-emerald-500 text-white font-black text-[11px] px-3.5 py-2 rounded-xl shadow-sm flex items-center gap-1">
                  Call <ArrowRight className="w-3.5 h-3.5"/>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const TR = {
  'ទំព័រដើម':'Home','ព័ត៌មាន':'Info','របាយការណ៍':'Reports','គណនី':'Account',
  'ស្វែងយល់':'Explore','មើលទាំងអស់':'View All','ជម្រើសទីតាំង':'Location Options',
  'ទិន្នន័យដែលបានបញ្ចូល':'Added Data','គ្មានទិន្នន័យ':'No data','បន្ថែម':'Add',
  'ទីតាំងខ្ញុំ':'My Location','របៀបប្រើប្រាស់':'How to use','ទូរស័ព្ទ':'Call','ផែនទី':'Map',
  'ឈ្មោះអ្នកប្រើប្រាស់ឧបករណ៍នេះ':'Device username','រក្សាទុក':'Save','កែប្រែ':'Edit',
  'ការកំណត់':'Settings','ចាកចេញ':'Logout','ផ្ញើសារ':'Send message','ទាំងអស់':'All',
  'ឃុំ':'Commune','ភូមិ':'Village','ប៉ូលីស':'Police','ពេទ្យ':'Hospital','សាលារៀន':'School',
  // បន្ថែមអត្ថបទផ្សេងទៀតនៅទីនេះ
};
export const tr = (kh) => (localStorage.getItem('tp_app_lang') === 'en' && TR[kh]) || kh;
const I18N = {
  // Navigation / General
  'ទំព័រដើម':'Home','ព័ត៌មាន':'Info','របាយការណ៍':'Reports','គណនី':'Account','អ្នកគ្រប់គ្រង':'Admin',
  'ទាំងអស់':'All','ឃុំ':'Commune','ភូមិ':'Village','ស្រុក':'District','ស្រុករតនមណ្ឌល':'Ratanak Mondul','រតនមណ្ឌល':'Ratanak Mondul','ស្រុកផ្សេងៗ':'Other Districts','ផ្សេងៗ':'Others',
  'ប៉ូលីស':'Police','ប៉ូលិស':'Police','ពេទ្យ':'Hospital','មន្ទីរពេទ្យ':'Hospital','សាលារៀន':'School','សង្កាត់':'Sangkat',
  'ដង':'views','លម្អិត':'Details','គ្មានទិន្នន័យ':'No data','បន្ថែម':'Add','កែប្រែ':'Edit','រក្សាទុក':'Save','លុប':'Delete','បោះបង់':'Cancel','បិទ':'Close','ព្រម':'OK','បដិសេធ':'Decline','ចាកចេញ':'Logout','ទូរស័ព្ទ':'Call','ផែនទី':'Map','ជ្រើសរើស':'Select','ទទួល':'Accept','អត់':'Decline',
  // Info
  'ទីតាំងខ្ញុំ':'My Location','របៀបប្រើប្រាស់':'How to use','របៀបប្រើប្រាស់ Web App':'How to use the Web App','មើលការណែនាំ':'View Guide','មើលជា Video':'Watch Video','កំពុងអភិវឌ្ឍ':'Under development',
  // Reports
  'របាយការណ៍ទិន្នន័យជាក់ស្ដែង':'Live Data Report','អ្នកប្រើប្រាស់សសរុប':'Total Users','អ្នកប្រើប្រាស់ (ខែនេះ)':'Users (This Month)','អ្នកប្រើប្រាស់ (ឆ្នាំនេះ)':'Users (This Year)','ទីតាំងសរុប':'Total Locations','ទីតាំងបញ្ចូល (ខែនេះ)':'Locations Added (This Month)','ទីតាំងបញ្ចូល (ឆ្នាំនេះ)':'Locations Added (This Year)','សរុបតាំងពីដើម':'Total since start','កំណើនអ្នកប្រើប្រាស់ប្រចាំឆ្នាំ':'Yearly User Growth','ស្ថិតិទីតាំងដែលបានបញ្ចូល':'Locations Added Statistics',
  'មករា':'Jan','កុម្ភៈ':'Feb','មីនា':'Mar','មេសា':'Apr','ឧសភា':'May','មិថុនា':'Jun','កក្កដា':'Jul','សីហា':'Aug','កញ្ញា':'Sep','តុលា':'Oct','វិច្ឆិកា':'Nov','ធ្នូ':'Dec',
  // Account
  'ឈ្មោះអ្នកប្រើប្រាស់ឧបករណ៍នេះ':'Device username','ការកំណត់':'Settings','Admin Portal របស់ប្រព័ន្ធ':'System Admin Portal','សំឡេងជូនដំណឹង (Ping Sound)':'Notification Sound (Ping)','បើក ឬបិទសំឡេងរោទ៍ពេលមានសារថ្មីចូល':'Turn the new-message sound on or off','បញ្ជាក់សិទ្ធិជាអភិបាល':'Confirm Admin Access','សូមបញ្ចូលលេខសម្ងាត់ Admin':'Enter the Admin password','ចូលគណនី':'Log in','ផ្អាក...':'Locked...',
  // Chat
  'ទំនាក់ទំនងឆាត':'Chat Contacts','ជ្រើសរើសស្ថាប័ន ឬមិត្តភក្តិដែលអ្នកចង់ឆាតឯកជនជាមួយ។':'Choose an institution or friend to chat with privately.','Add មិត្ត':'Add Friend','ក្នុងមូលដ្ឋាន':'Local','សុំធ្វើមិត្ត':'Add friend','បានផ្ញើសំណើរ':'Request sent','ចង់ក្លាយជាមិត្តរបស់អ្នក':'wants to be your friend','បញ្ជីទំនាក់ទំនង៖':'Contact list:','មិត្តឯកជន':'Private friend','ស្ថាប័ន':'Institution','ស្វែងរកគណនីមិត្តភក្តិ':'Find friend accounts','គ្មានគណនីដែលត្រូវស្វែងរកទេ':'No matching accounts','មិន Online ⚪':'Not online ⚪','ចាប់ផ្តើមការសន្ទនា...':'Start the conversation...','ចម្លងអត្ថបទ':'Copy text','កែប្រែ (Edit)':'Edit','លុបចោល (Delete)':'Delete','Online • ឆ្លើយតបរហ័ស':'Online • Fast reply','កំពុងកែប្រែសារ':'Editing message','ប្រកាសទូទៅ':'Announcement','ប្រលែងដៃដើម្បីផ្ញើ 📤':'Release to send 📤','ផ្ញើររូបភាព':'Send photo','ផ្ញើទីតាំង (GPS)':'Send location (GPS)','🗺️ បើកផែនទី Google Maps':'🗺️ Open Google Maps','តម្រូវឲ្យមានឈ្មោះគណនី':'Account name required','កំណត់ឈ្មោះឥឡូវនេះ':'Set your name now','មុខងារឆាតត្រូវបានបិទ':'Chat is turned off','អភិបាលប្រព័ន្ធបានបិទមុខងារនេះជាបណ្តោះអាសន្ន។':'The admin has temporarily disabled this feature.','Admin Support':'Admin Support','អ្នកគ្រប់គ្រងប្រព័ន្ធ':'System Administrator','📍 គណនាចម្ងាយសរុប (A → B)':'📍 Total distance (A → B)',
  // Location modal / card
  'អាសយដ្ឋាន':'Address','ព័ត៌មានលម្អិត':'Details','គ្មានការពណ៌នាព័ត៌មានបន្ថែមទេ។':'No additional description.','ជ្រើសរើសលេខទូរស័ព្ទ':'Choose a phone number',
  // Add form
  'បន្ថែមទិន្នន័យ៖ ស្រុករតនមណ្ឌល':'Add Data: Ratanak Mondul District','បន្ថែមទិន្នន័យ៖ ស្រុកផ្សេងៗ':'Add Data: Other Districts','ចំណងជើង / ឈ្មោះទីតាំង *':'Title / Location name *','ប្រភេទ Category *':'Category *','ព័ត៌មានទំនាក់ទំនង (Contacts) *':'Contacts *','ថែមឈ្មោះ/តួនាទីថ្មី':'Add name/role','ឈ្មោះ ឬ តួនាទី':'Name or role','លេខទូរស័ព្ទរបស់គាត់':'Phone numbers','ថែមលេខឲ្យគាត់':'Add number','កំណត់ទីតាំង':'Set location','ទីតាំង (GPS)':'Location (GPS)','កំពុងចាប់ទីតាំង...':'Getting location...','✓ ចាប់បានទីតាំងជោគជ័យ':'✓ Location captured','ចុចដើម្បីទាញយក GPS':'Tap to get GPS','រូបភាព (Upload Picture) *':'Picture (Upload) *','ប្តូររូបភាព':'Change picture','ចុចដើម្បី Upload រូបភាព':'Tap to upload a picture','ការពណ៌នា':'Description','កំពុងផ្ញើរ...':'Sending...','✓ បញ្ចូលទិន្នន័យ (Auto Approve)':'✓ Add data (Auto Approve)','📤 ផ្ញើរសំណើរទៅកាន់ Admin':'📤 Send request to Admin',
  'ឈ្មោះទីតាំង...':'Location name...','ឧ: លោក មេឃុំ...':'e.g. Commune chief...','ឧ: 012 345 678...':'e.g. 012 345 678...','ខេត្ត...':'Province...','ស្រុក...':'District...','សរសេរការពណ៌នាខ្លីៗ...':'Write a short description...','សរសេរសារ...':'Write a message...','កំណត់ឈ្មោះរបស់អ្នក...':'Set your name...','លេខសម្ងាត់...':'Password...','ស្វែងរកឈ្មោះសមាជិក...':'Search member name...','ស្វែងរកតាមឈ្មោះ ឬ UID...':'Search by name or UID...','បញ្ចូលឈ្មោះគណនីឧបករណ៍នេះ...':'Enter this device account name...',
  // Admin
  'ទិន្នន័យ & ទីតាំង':'Data & Locations','ផ្ញើសារ':'Send Message','ផែនទីអ្នកប្រើ (Live)':'User Map (Live)','គ្រប់គ្រងសមាជិក':'Manage Members','គ្រប់គ្រង របៀបប្រើប្រាស់':'Manage How-to','សំណើសម្រុះសម្រួល':'Appeals','អនុម័តសំណើរ':'Approvals','ប្រព័ន្ធគ្រប់គ្រងទិន្នន័យផ្លូវការ':'Official Data Management System',
  'ការគ្រប់គ្រងគណនី និងអ្នកប្រើប្រាស់':'Account & User Management','រាល់សកម្មភាពមានដូចជា ប្លុក លុប ឬព្រមានសមាជិក':'Actions such as block, delete or warn members','Download ទិន្នន័យ':'Download data','បញ្ចូលទៅ Flash USB':'Save to Flash USB','លុប User ទាំងអស់ចោល':'Delete all users','សមាជិក':'Member','ស្ថានភាព':'Status','សកម្មភាព (Actions)':'Actions','ធម្មតា ✅':'Normal ✅','Blocked 🚫':'Blocked 🚫','សកម្មភាព:':'Actions:',
  'សមាជិកដែលបានចុះឈ្មោះ:':'Registered members:','នាក់':'people','កំពុង Online:':'Online now:',
  'ផ្ញើសារ ':'Send ','សរសេរសារនៅទីនេះ...':'Write your message here...','គ្រប់គ្រង របៀបប្រើប្រាស់ Web App':'Manage Web App How-to','ផ្នែកទី១: ការណែនាំ (Guides)':'Part 1: Guides','ផ្នែកទី២: Video ការណែនាំ':'Part 2: Guide Video','រក្សាទុក (Save)':'Save',
  'សម្អាត Logs ទាំងអស់':'Clear all logs','គ្មានសកម្មភាពគួរឱ្យសង្ស័យឡើយ ✅':'No suspicious activity ✅','ការកំណត់ចលនាទំព័រដើម & UI':'Home animation & UI settings','មុខងារឆាត និងផ្ញើសារ':'Chat & messaging','ចលនាគ្រាប់ផ្កាយ Cosmic Theme':'Cosmic Theme star animation',
  'សំណើររង់ចាំ (Pending:':'Pending requests (','គ្មានសំណើរថ្មីទេ':'No new requests','ព្រម ':'Approve ','មិនព្រម':'Reject','យល់ព្រម':'Approve','សំណើសម្រុះសម្រួលទណ្ឌកម្ម (Appeals List)':'Penalty Appeals List','គ្មានសំណើរសុំសម្រុះសម្រួលថ្មីទេ':'No new appeals',
  'រចនាសម្ព័ន្ធទីតាំង (រតនមណ្ឌល)':'Location structure (Ratanak Mondul)','បន្ថែមឃុំថ្មី':'Add new commune','បន្ថែមភូមិថ្មី':'Add new village','ឈ្មោះឃុំ...':'Commune name...','ឈ្មោះភូមិ...':'Village name...','ជ្រើសរើសឃុំ...':'Select commune...','គ្មានភូមិ':'No villages','ស្រុករតនមណ្ឌល ':'Ratanak Mondul ','១. ស្រុករតនមណ្ឌល':'1. Ratanak Mondul District','២. ស្រុកផ្សេងៗ':'2. Other Districts',
  'កែប្រែទិន្នន័យទីតាំង':'Edit location data','ព័ត៌មានទំនាក់ទំនង (JSON Editor)':'Contacts (JSON Editor)',
  // Ban / appeal / call
  'កំពុងរង់ចាំការត្រួតពិនិត្យ':'Waiting for review','ត្រឡប់ក្រោយ':'Back','ផ្ញើសំណើ':'Submit request','គណនីត្រូវបានបិទ! (Device Blocked)':'Account blocked! (Device Blocked)','វីដេអូខល (Video Call)':'Video Call','ហៅសំឡេង (Voice Call)':'Voice Call','កំពុងហៅ (Calling)...':'Calling...',
};

// ប្រយោគ/បំណែកសម្រាប់ Toast និងអត្ថបទមានអថេរ (ជំនួសបំណែក)
const I18N_PART = {
  'ក្នុងខែទី':'In month','ក្នុងឆ្នាំ':'In year','បញ្ជីខ្សែទូរស័ព្ទទាក់ទង':'Phone lines','ចម្ងាយពីអ្នក:':'Distance from you:','ម៉ែត្រ (m)':'m','គីឡូម៉ែត្រ (KM)':'KM',
  'សំណើរសុំធ្វើមិត្ត':'Friend requests','អ្នកកំពុងស្ថិតនៅ ឃុំ:':'You are in Commune:','ភូមិ:':'Village:','ឃុំ:':'Commune:',
  'សូមបញ្ចូលចំណងជើង ឬឈ្មោះទីតាំង':'Please enter a title or location name','សូមបញ្ចូលរូបភាព':'Please add a picture','សូមបញ្ចូលឈ្មោះ និងលេខទូរស័ព្ទទំនាក់ទំនងយ៉ាងហោចណាស់ ១ ខ្សែ!':'Enter at least 1 contact name and phone number!',
  'ទិន្នន័យត្រូវបានបញ្ចូលជោគជ័យ ✅':'Data added successfully ✅','សំណើររបស់អ្នកកំពុងរង់ចាំការត្រួតពិនិត្យពី Admin':'Your request is waiting for Admin review','បរាជ័យក្នុងការបញ្ជូន:':'Failed to submit:','សូមបើក Location ឧបករណ៍របស់អ្នក':'Please turn on your device Location','ឧបករណ៍របស់អ្នកមិនគាំទ្រ GPS ទេ':'Your device does not support GPS',
  'សូមអនុញ្ញាតសិទ្ធិប្រើប្រាស់ Location ឧបករណ៍របស់អ្នកជាមុនសិន':'Please allow Location access first','មិនអាចកំណត់ទីតាំងភូមិ/ឃុំបានទេ ដោយសារខ្វះទិន្នន័យ GPS ក្នុងប្រព័ន្ធ។':'Cannot determine the village/commune: not enough GPS data.',
  'សូមកំណត់ឈ្មោះគណនីជាមុនសិន ដើម្បីអាចបញ្ចូលទិន្នន័យបាន':'Please set your account name first to add data','សូមចុះឈ្មោះគណនីជាមុនសិន មុននឹងអាចឆាតបាន':'Please register an account before chatting','សូមកំណត់ឈ្មោះគណនីសិន':'Please set your account name first',
  'ចុះឈ្មោះគណនីបានជោគជ័យ!':'Account registered successfully!','សូមបញ្ជាក់ឈ្មោះគណនីរបស់អ្នក':'Please enter your account name','ឈ្មោះមិនត្រឹមត្រូវ!':'Invalid name!',
  'បានបិទសំឡេង (Muted)':'Sound muted','បានបើកសំឡេង (Unmuted)':'Sound on','សូមបំពេញលេខសម្ងាត់':'Please enter the password','ចូលប្រើជាគណនី ADMIN ជោគជ័យ ✅':'Logged in as ADMIN ✅','លេខសម្ងាត់មិនត្រឹមត្រូវ':'Incorrect password',
  'រក្សាទុកឈ្មោះនិង Bio បានជោគជ័យ ✅':'Name and Bio saved ✅','បានប្តូររូបភាព Profile និងរក្សាទុកចូល Database ជោគជ័យ ✅':'Profile picture updated ✅','ឈ្មោះមិនអាចទទេ ឬដាក់ថាភ្ញៀវទេ':'Name cannot be empty or "Guest"',
  'បានផ្ញើទីតាំង GPS ទៅកាន់ម្ចាស់ទិន្នន័យជោគជ័យ ✅':'GPS location sent to the owner ✅','ផ្ញើទីតាំងជោគជ័យ':'Location sent','ផ្ញើររូបភាពជោគជ័យ':'Photo sent','បានចម្លង (Copied)':'Copied',
  'អនុម័តជោគជ័យ ✅':'Approved ✅','បានបដិសេធសំណើរ':'Request rejected','លុបទិន្នន័យបានជោគជ័យ':'Data deleted','សម្អាតបានជោគជ័យ':'Cleared','បានចាកចេញពី Admin':'Logged out of Admin','រក្សាទុករួចរាល់ ✅':'Saved ✅','លុបជោគជ័យ ✅':'Deleted ✅',
  'បានយល់ព្រមបើកគណនីឡើងវិញ':'Account re-enabled','បានបដិសេធសំណើរសម្រុះសម្រួល':'Appeal rejected','បន្ថែមទំនាក់ទំនងឆាតថ្មីជោគជ័យ ✅':'Chat contact added ✅','ទាញយកទិន្នន័យជោគជ័យ ✅':'Data downloaded ✅','សូមសរសេរសារសិន':'Please write a message first','សូមជ្រើសរើសអ្នកទទួលយ៉ាងហោចណាស់ម្នាក់':'Select at least one recipient',
  'បញ្ជាក់ការលុប':'Confirm deletion','បញ្ជាក់ការបដិសេធ':'Confirm rejection','តើអ្នកពិតជាចង់លុបទិន្នន័យទីតាំងនេះមែនទេ?':'Do you really want to delete this location?',
};

const _i18nOrig = new WeakMap();
const _i18nIsEn = () => localStorage.getItem('tp_app_lang') === 'en';
const _i18nExact = Object.assign({}, I18N, I18N_PART, I18N_EXTRA, I18N_EXACT_ONLY);
const _i18nPartMap = Object.assign({}, I18N, I18N_PART, I18N_EXTRA);
const _i18nPartList = Object.entries(_i18nPartMap)
  .filter(([k]) => k && k.trim().length >= 2)
  .sort((a, b) => b[0].length - a[0].length);
const _khCharRe = /[\u1780-\u17FF]/;
const _i18nTr = (s) => {
  if (!s || !_khCharRe.test(s)) return s;
  const t = s.trim();
  if (!t) return s;
  if (_i18nExact[t] !== undefined) return s.replace(t, _i18nExact[t]);
  let out = s;
  for (const [k, v] of _i18nPartList) {
    if (out.includes(k)) {
      out = out.split(k).join(v);
      if (!_khCharRe.test(out)) break;
    }
  }
  out = convertKhmerDigits(out);
  return out;
};
const _isSkippedNode = (el) => {
  if (!el) return false;
  const tag = el.nodeName;
  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'CODE' || tag === 'PRE') return true;
  if (el.closest && el.closest('[data-no-i18n]')) return true;
  return false;
};
const _i18nNode = (n) => {
  if (!n || n.nodeType !== 3) return;
  if (_isSkippedNode(n.parentElement || n.parentNode)) return;
  const rec = _i18nOrig.get(n);
  if (rec && n.nodeValue === rec.shown) {
    if (!_i18nIsEn()) { n.nodeValue = rec.orig; _i18nOrig.delete(n); }
    return;
  }
  if (!_i18nIsEn()) return;
  const src = n.nodeValue;
  if (!src || !_khCharRe.test(src)) return;
  const out = _i18nTr(src);
  if (out !== src) { _i18nOrig.set(n, { orig: src, shown: out }); n.nodeValue = out; }
  else if (rec) _i18nOrig.delete(n);
};
const _i18nAttrs = (el) => {
  if (!el || !el.getAttribute) return;
  if (el.closest && el.closest('[data-no-i18n]')) return;
  ['placeholder', 'title', 'aria-label'].forEach(a => {
    const v = el.getAttribute(a);
    if (v == null) return;
    const key = '__i18n_' + a;
    const rec = el[key];
    if (rec && v === rec.shown) { if (!_i18nIsEn()) { el.setAttribute(a, rec.orig); el[key] = null; } return; }
    if (!_i18nIsEn()) return;
    if (!_khCharRe.test(v)) return;
    const out = _i18nTr(v);
    if (out !== v) { el[key] = { orig: v, shown: out }; el.setAttribute(a, out); }
  });
};
const _i18nWalk = (root) => {
  if (!root) return;
  if (root.nodeType === 3) return _i18nNode(root);
  if (root.nodeType !== 1) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) _i18nNode(n);
  _i18nAttrs(root);
  if (root.querySelectorAll) {
    root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(_i18nAttrs);
  }
};
let _i18nObs = null;
const applyAppLanguage = (l) => {
  localStorage.setItem('tp_app_lang', l);
  document.documentElement.lang = l === 'en' ? 'en' : 'km';
  document.title = l === 'en' ? BASE_APP_TITLE_EN : BASE_APP_TITLE;
  try { window.dispatchEvent(new CustomEvent('tp_lang_change', { detail: l })); } catch {}
  _i18nWalk(document.body);
  requestAnimationFrame(() => _i18nWalk(document.body));
  setTimeout(() => _i18nWalk(document.body), 120);
};
const startAutoTranslate = () => {
  if (_i18nObs) return;
  document.documentElement.lang = _i18nIsEn() ? 'en' : 'km';
  _i18nObs = new MutationObserver(muts => {
    if (!_i18nIsEn()) return;
    for (const m of muts) {
      if (m.type === 'characterData') _i18nNode(m.target);
      else if (m.type === 'attributes') _i18nAttrs(m.target);
      else m.addedNodes.forEach(_i18nWalk);
    }
  });
  _i18nObs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  _i18nWalk(document.body);
};
export default function App() {
  // Streamlining initial state load from local storage for 0ms render delay (Offline-First)
  // FIXED: Using a permanent device ID with Cookie Fallback to prevent profile loss on refresh or storage clear
  const getInitialUser = () => {
      let localToken = localStorage.getItem('tp_cambodia_device_id');
      
      // ប្រសិនបើក្នុង LocalStorage ត្រូវទូរស័ព្ទលុបចោល, ព្យាយាមទាញយកពីប្រព័ន្ធ Cookie វិញ
      if (!localToken) {
         const cookieMatch = document.cookie.match(/(?:^|; )tp_device_id=([^;]*)/);
         if (cookieMatch) localToken = cookieMatch[1];
      }
      
      // បើគ្មានសោះ ទើបបង្កើតថ្មី
      if (!localToken) {
         const rawId = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') ? crypto.randomUUID().replace(/-/g, '') : (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
         localToken = 'dev_uuid_' + rawId;
      }
      
      // រក្សាទុកចូលទាំង LocalStorage និង Cookie (សុពលភាព ១ ឆ្នាំ)
      localStorage.setItem('tp_cambodia_device_id', localToken);
      document.cookie = `tp_device_id=${localToken}; max-age=31536000; path=/`; 
      
      return { uid: localToken, isAnonymous: true };
  };

  const [user, setUser] = useState(getInitialUser);
  const [authReady, setAuthReady] = useState(() => Boolean(auth && auth.currentUser));
  const [fbAuthUid, setFbAuthUid] = useState(() => (auth && auth.currentUser ? auth.currentUser.uid : ''));
  
  const [language, setLanguage] = useState(() => localStorage.getItem('tp_app_lang') || 'kh');

  const [currentPage, setCurrentPage] = useState(() => {
      const u = getInitialUser();
      const isGuest = localStorage.getItem('tp_is_guest') === 'true'; // កែប្រែទៅប្រើ localStorage ដើម្បីកុំឲ្យលោតសួររាល់ពេលចូល PWA
      const savedName = localStorage.getItem(`tp_username_${u.uid}`);
      if (isGuest || (savedName && savedName !== 'ភ្ញៀវ')) return 'app';
      return 'gateway';
  }); 
  const [showRegModal, setShowRegModal] = useState(false);
  const [regName, setRegName] = useState('');

  const [currentView, setCurrentView] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  
  // FIXED: Persistent Admin session via localStorage for instant PWA load
  const [isAdmin, setIsAdmin] = useState(() => localStorage.getItem('tp_admin_session') === 'true');
  
  /* Customized logo and background states */
  const [appLogo, setAppLogo] = useState(() => localStorage.getItem('tp_cache_appLogo') || 'logo.png');
  
  useEffect(() => {
     localStorage.setItem('tp_admin_session', isAdmin);
  }, [isAdmin]);

  const [customBg, setCustomBg] = useState(() => localStorage.getItem('tp_cache_customBg') || '#f8fafc');
  const [gatewayBg, setGatewayBg] = useState(() => localStorage.getItem('tp_cache_gatewayBg') || '');
  const [homeBannerIcon, setHomeBannerIcon] = useState(() => localStorage.getItem('tp_cache_homeBannerIcon') || '');
  
  // Instant profile loading from local cache
  const [profile, setProfile] = useState(() => {
      const u = getInitialUser();
      const cachedProfile = loadFastCacheSync(`profile_${u.uid}`, null);
      const savedName = localStorage.getItem(`tp_username_${u.uid}`);
      if (cachedProfile && typeof cachedProfile === 'object') {
         return {
            avatar: 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
            isBanned: false,
            warnings: 0,
            ...cachedProfile,
            username: savedName || cachedProfile.username || '',
            role: localStorage.getItem('tp_admin_session') === 'true' ? 'admin' : (cachedProfile.role || 'user'),
         };
      }
      return { 
         username: savedName || '', 
         avatar: 'https://cdn-icons-png.flaticon.com/512/149/149071.png', 
         isBanned: false, 
         warnings: 0, 
         role: localStorage.getItem('tp_admin_session') === 'true' ? 'admin' : 'user'
      };
  });
  
  // ទិន្នន័យពិតប្រាកដបម្រុងទុក ដើម្បីឲ្យលោតមកភ្លាមៗ ០ វិនាទី (Instant Load 0s)
  const PRELOAD_REAL_DATA = [];

  // Two-tier Offline-First Cache (0ms localStorage lite + ~10ms IndexedDB full hydration)
  const [locations, setLocations] = useState(() => {
     const c = loadFastCacheSync('locations', [], 'tp_cache_locations');
     return Array.isArray(c) ? c : [];
  });  
  const [usersList, setUsersList] = useState(() => {
     const c = loadFastCacheSync('users', [], 'tp_cache_users');
     return Array.isArray(c) ? c : [];
  });  
  const [chats, setChats] = useState(() => {
     const c = loadFastCacheSync('chats', [], 'tp_cache_chats');
     return Array.isArray(c) ? c : [];
  });          
  const [chatTargets, setChatTargets] = useState(() => {
     const c = loadFastCacheSync('chatTargets', [], 'tp_cache_chatTargets');
     return Array.isArray(c) ? c : [];
  });
  const [myContacts, setMyContacts] = useState([]); 
  const [friendRequests, setFriendRequests] = useState([]);
  const [cyberLogs, setCyberLogs] = useState(() => {
     const c = loadFastCacheSync('cyberLogs', []);
     return Array.isArray(c) ? c : [];
  });
  const [activityLogs, setActivityLogs] = useState([]);
  const [notifications, setNotifications] = useState(() => {
     const c = loadFastCacheSync('notifications', []);
     return Array.isArray(c) ? c : [];
  });
  const [dismissedNotifIds, setDismissedNotifIds] = useState(() => {
     try {
       const raw = localStorage.getItem('tp_dismissed_notifs');
       const arr = raw ? JSON.parse(raw) : [];
       return Array.isArray(arr) ? arr : [];
     } catch { return []; }
  });
  const [favorites, setFavorites] = useState(() => {
     const c = loadFastCacheSync('favorites', {});
     return (c && typeof c === 'object' && !Array.isArray(c)) ? c : {};
  });
  const [dbRegions, setDbRegions] = useState(() => {
     const c = loadFastCacheSync('regions', DEFAULT_REGIONS, 'tp_cache_regions');
     return (c && typeof c === 'object') ? c : DEFAULT_REGIONS;
  });
  const [appeals, setAppeals] = useState([]);
  const [cosmicTheme, setCosmicTheme] = useState(() => localStorage.getItem('tp_cosmic') === 'true');
  const [chatFeatureEnabled, setChatFeatureEnabled] = useState(() => localStorage.getItem('tp_chat_enabled') !== 'false');

  const [boostModeEnabled, setBoostModeEnabled] = useState(() => localStorage.getItem('tp_boost_enabled') === 'true');
  const [boostFeatureRemoved, setBoostFeatureRemoved] = useState(() => localStorage.getItem('tp_boost_removed') === 'true');
  const [appStats, setAppStats] = useState(() => {
     const c = loadFastCacheSync('stats', { visitorCount: 0, fakeUsers: 0 });
     return (c && typeof c === 'object') ? c : { visitorCount: 0, fakeUsers: 0 };
  });

  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isFetchingData, setIsFetchingData] = useState(() => {
     const c = loadFastCacheSync('locations', [], 'tp_cache_locations');
     return !(Array.isArray(c) && c.length > 0);
  });
  const liveLoadedRef = useRef({ locations: false, users: false, chats: false, chatTargets: false, notifications: false, activityLogs: false });
  
  const handleOpenLocation = async (loc) => {
    setSelectedLocation(loc);
    if (loc) {
      logUserAction('action_view', 'ចុចមើលទិន្នន័យ', `${safeStr(loc.title)}${loc.commune ? ` (${safeStr(loc.commune)})` : ''}`);
    }
    // បង្កើនចំនួនអ្នកចូលមើលនៅក្នុង Database
    if (db && loc.id) {
       try {
           let incAmount = 1;
           // បើមើលមុខងារ Boost (ON) វានឹងលោតចំនួនអ្នកមើលទិន្នន័យពី ១២ ទៅ ១៥ ដង ក្នុងមួយដង
           if (boostModeEnabled) {
               incAmount = Math.floor(Math.random() * 4) + 12; 
           }
           const locRef = doc(db, 'artifacts', appId, 'public', 'data', 'user_admin_data', loc.id);
           await updateDoc(locRef, { views: increment(incAmount) });
       } catch (e) {
           console.log("View count error:", e);
       }
    }
  };

  const [toast, setToast] = useState(null);
  const [gpsStatus, setGpsStatus] = useState(() => (readCachedGps() ? 'green' : 'red')); 
  const [gpsCoords, setGpsCoords] = useState(() => readCachedGps());
  const gpsCoordsRef = useRef(gpsCoords);
  useEffect(() => { gpsCoordsRef.current = gpsCoords; }, [gpsCoords]);
  const gpsWatchIdRef = useRef(null);
  const lastSavedGpsRef = useRef({ lat: 0, lng: 0, time: 0 });
  
  const previousChatCount = useRef(0);
  const [activeChatUser, setActiveChatUser] = useState(null);
  
  const [isSoundMuted, setIsSoundMuted] = useState(() => localStorage.getItem('tp_sound_muted') === 'true');
  const [appealText, setAppealText] = useState('');
  const [appealPhoto, setAppealPhoto] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [showAppealConfirm, setShowAppealConfirm] = useState(false);
  const videoRef = useRef(null);
  const streamObjectRef = useRef(null);

  const [callPickerState, setCallPickerState] = useState({ isOpen: false, title: '', contacts: [] });

  /* WebRTC Voice & Video Call States */
  const [callState, setCallState] = useState({ isActive: false, status: 'idle', duration: 0, isVideo: false, isMicOn: true, isCameraOn: true, isSpeakerOn: true, peerInfo: null });
  const [incomingCall, setIncomingCall] = useState(null);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const callIdRef = useRef(null);
  const callDurationTimerRef = useRef(null);

  /* Form modal states */
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({ 
    title: '', 
    image: '', 
    coords: null, 
    mapUrl: '', 
    desc: '', 
    category: 'ឃុំ', 
    province: '', 
    district: 'រតនមណ្ឌល', 
    commune: '', 
    village: '',
    contacts: [{ name: '', phones: [''] }]
  });
  const [isFormSubmitting, setIsFormSubmitting] = useState(false);
  const [isFormFetchingGps, setIsFormFetchingGps] = useState(false);

  // Trigger call flow based on amount of phone lines
  const triggerCallFlow = (location) => {
    const parsed = parseContactsList(location);
    const flatLines = parsed.flatMap(c => {
      const list = (Array.isArray(c.phones) && c.phones.length > 0) ? c.phones : (c.phone ? [c.phone] : []);
      return list.filter(Boolean).map(ph => ({ name: c.name, phone: ph }));
    });
    if (flatLines.length === 0) return showToast('គ្មានលេខទូរស័ព្ទសម្រាប់ទំនាក់ទំនងឡើយ', 'error');
    if (flatLines.length === 1) {
      logUserAction('action_call', 'Call ទូរស័ព្ទ', location.title || flatLines[0].name, flatLines[0].phone);
      window.location.href = `tel:${flatLines[0].phone}`;
    } else {
      setCallPickerState({ isOpen: true, title: location.title || 'ស្ថាប័ន', contacts: flatLines });
    }
  };

  const showToast = (msg, type = 'success', duration = 3000) => { 
      setToast({ msg: safeStr(msg), type }); 
      setTimeout(() => setToast(null), duration); 
  };

  const computeFullViewportHeight = () => {
    if (typeof window === 'undefined') return '100dvh';
    const isStandalone = window.navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches || window.matchMedia?.('(display-mode: fullscreen)').matches;
    const isIOS = /iPad|iPhone|iPod/.test(window.navigator.userAgent || '') || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
    const isPortraitMobile = window.innerWidth < 768 && window.innerHeight > window.innerWidth;
    const screenH = window.screen?.height || 0;
    const innerH = window.innerHeight || 0;
    const diff = screenH - innerH;
    if ((isStandalone || (isIOS && isPortraitMobile)) && diff >= 0 && diff <= 90 && screenH > 0) {
      return `${screenH}px`;
    }
    return isStandalone ? '100lvh' : '100dvh';
  };

  const [fullViewportHeight, setFullViewportHeight] = useState(computeFullViewportHeight);

useEffect(() => { 
    let meta = document.querySelector('meta[name="viewport"]');
    if (!meta) { 
      meta = document.createElement('meta'); meta.name = 'viewport'; document.head.appendChild(meta); 
    }
    meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=0, viewport-fit=cover';
    injectStyles(); 
    startAutoTranslate();

    const updateViewportHeight = () => {
      setFullViewportHeight(computeFullViewportHeight());
      const isIOS = /iPad|iPhone|iPod/.test(window.navigator.userAgent || '') || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
      const isStandalone = window.navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches || window.matchMedia?.('(display-mode: fullscreen)').matches;
      document.documentElement.classList.toggle('is-ios-mobile', isIOS && window.innerWidth < 768);
      document.documentElement.classList.toggle('is-ios-standalone', isIOS && isStandalone);
    };
    updateViewportHeight();
    window.addEventListener('resize', updateViewportHeight);
    window.addEventListener('orientationchange', updateViewportHeight);

    const onLangChange = (e) => {
      const next = (e && e.detail) || localStorage.getItem('tp_app_lang') || 'kh';
      setLanguage(next);
    };
    window.addEventListener('tp_lang_change', onLangChange);

    // Hydrate full cached payloads (including base64 images) from IndexedDB in ~10ms before Firebase finishes
    let cancelled = false;
    (async () => {
      const [idbLocs, idbUsers, idbChats, idbTargets, idbNotifs] = await Promise.all([
        loadFastCacheIDB('locations'),
        loadFastCacheIDB('users'),
        loadFastCacheIDB('chats'),
        loadFastCacheIDB('chatTargets'),
        loadFastCacheIDB('notifications'),
      ]);
      if (cancelled) return;
      if (!liveLoadedRef.current.locations && Array.isArray(idbLocs) && idbLocs.length > 0) {
        setLocations(idbLocs);
        setIsFetchingData(false);
      }
      if (!liveLoadedRef.current.users && Array.isArray(idbUsers) && idbUsers.length > 0) {
        setUsersList(idbUsers);
      }
      if (!liveLoadedRef.current.chats && Array.isArray(idbChats) && idbChats.length > 0) {
        setChats(idbChats);
      }
      if (!liveLoadedRef.current.chatTargets && Array.isArray(idbTargets) && idbTargets.length > 0) {
        setChatTargets(idbTargets);
      }
      if (!liveLoadedRef.current.notifications && Array.isArray(idbNotifs) && idbNotifs.length > 0) {
        setNotifications(idbNotifs);
      }
    })();

    // Prevent endless skeleton spinner if offline or on dead connection
    const fetchSafetyTimer = setTimeout(() => {
      setIsFetchingData(false);
    }, navigator.onLine ? 6000 : 1200);

    return () => {
      cancelled = true;
      clearTimeout(fetchSafetyTimer);
      window.removeEventListener('resize', updateViewportHeight);
      window.removeEventListener('orientationchange', updateViewportHeight);
      window.removeEventListener('tp_lang_change', onLangChange);
    };
  }, []);

  useEffect(() => {
    if (_i18nIsEn()) {
      _i18nWalk(document.body);
      const t = setTimeout(() => _i18nWalk(document.body), 100);
      return () => clearTimeout(t);
    }
  }, [currentPage, currentView, language, notificationsOpen]);

  useEffect(() => {
    let _themeMeta = document.querySelector('meta[name="theme-color"]');
    const rootEl = document.getElementById('root');
    if (!_themeMeta) {
      _themeMeta = document.createElement('meta');
      _themeMeta.name = 'theme-color';
      document.head.appendChild(_themeMeta);
    }
    _themeMeta.content = '#ffffff';
    document.documentElement.style.height = fullViewportHeight;
    document.body.style.height = fullViewportHeight;
    if (rootEl) rootEl.style.height = fullViewportHeight;
    if (currentPage === 'gateway') {
      document.body.style.position = '';
      document.body.style.overflow = 'hidden';
      if (rootEl) rootEl.style.overflow = 'hidden';
      if (gatewayBg) {
        document.documentElement.style.backgroundColor = '#ffffff';
        document.documentElement.style.backgroundImage = `url(${gatewayBg})`;
        document.documentElement.style.backgroundSize = 'cover';
        document.documentElement.style.backgroundPosition = 'center top';
        document.documentElement.style.backgroundRepeat = 'no-repeat';
        document.body.style.backgroundColor = '#ffffff';
        document.body.style.backgroundImage = `url(${gatewayBg})`;
        document.body.style.backgroundSize = 'cover';
        document.body.style.backgroundPosition = 'center top';
        document.body.style.backgroundRepeat = 'no-repeat';
      } else {
        document.documentElement.style.backgroundImage = '';
        document.body.style.backgroundImage = '';
        document.documentElement.style.backgroundColor = '#ffffff';
        document.body.style.backgroundColor = '#ffffff';
      }
    } else {
      document.body.style.position = '';
      document.body.style.overflow = '';
      if (rootEl) rootEl.style.overflow = '';
      document.documentElement.style.backgroundImage = '';
      document.body.style.backgroundImage = '';
      document.documentElement.style.backgroundColor = '#ffffff';
      document.body.style.backgroundColor = '#ffffff';
      let themeMeta = document.querySelector('meta[name="theme-color"]');
      if (!themeMeta) {
        themeMeta = document.createElement('meta');
        themeMeta.name = 'theme-color';
        document.head.appendChild(themeMeta);
      }
      themeMeta.content = '#ffffff';
    }
  }, [currentPage, gatewayBg, fullViewportHeight]);

  useEffect(() => {
    const handleVisitorStats = async () => {
      if (!db || !authReady) return;
      try {
        await ensureFirebaseAuth();
        // ប្តូរទៅប្រើ sessionStorage ដើម្បីឲ្យរាល់ពេលចូល App (Reload/New Session ឬឆ្លងខែថ្មី) វានឹងរាប់ចំនួនអ្នកមើលថ្មី និងបូក +1 ចូលខែបច្ចុប្បន្ន
        const dNow = new Date();
        const monthKey = `${dNow.getFullYear()}-${String(dNow.getMonth() + 1).padStart(2, '0')}`;
        const isAlreadyCounted = sessionStorage.getItem('tp_visitor_counted_month') === monthKey;
        const statsRef = doc(db, 'artifacts', appId, 'public', 'stats');
        if (!isAlreadyCounted) {
          let isBoost = false;
          try {
             const themeSnap = await getDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme'));
             if (themeSnap.exists() && themeSnap.data().boostModeEnabled) isBoost = true;
          } catch(e) {}
          
          // ពេលបើកមុខងារ Boost នឹងលោតម្តង ១២ ទៅ ១៥នាក់។ តែបើបិទ គឺលោត ០ (បូក ១ ធម្មតា)
          let fakeInc = isBoost ? (Math.floor(Math.random() * 4) + 12) : 0; 
          
          await setDoc(statsRef, { 
              visitorCount: increment(1),
              fakeUsers: increment(fakeInc),
              monthly: { [monthKey]: increment(1) }
          }, { merge: true });
          sessionStorage.setItem('tp_visitor_counted_month', monthKey);
          sessionStorage.setItem('tp_visitor_counted_session', 'true');
        }

        // រាប់ចូល +1 ក្នុង "អ្នកចុចរំលង" ពេលភ្ញៀវចុចរំលងចូលប្រើប្រាស់
        const isG = localStorage.getItem('tp_is_guest') === 'true';
        const isAdm = localStorage.getItem('tp_admin_session') === 'true';
        if (isG && !isAdm && !sessionStorage.getItem('tp_guest_entry_counted')) {
          await setDoc(statsRef, { guestSkipCount: increment(1) }, { merge: true });
          sessionStorage.setItem('tp_guest_entry_counted', 'true');
        }
      } catch (e) {}
    };
    handleVisitorStats();
  }, [db, authReady, fbAuthUid]);

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setFbAuthUid(currentUser.uid);
        setAuthReady(true);
      } else {
        ensureFirebaseAuth().then((u) => {
          if (u) {
            setFbAuthUid(u.uid);
            setAuthReady(true);
          }
        });
      }
    });
    if (auth.currentUser) {
      setFbAuthUid(auth.currentUser.uid);
      setAuthReady(true);
    } else {
      ensureFirebaseAuth().then((u) => {
        if (u) {
          setFbAuthUid(u.uid);
          setAuthReady(true);
        }
      });
    }
    const offlineFallback = setTimeout(() => {
      setAuthReady(true);
      if (!navigator.onLine) setIsFetchingData(false);
    }, navigator.onLine ? 2500 : 500);
    return () => {
      clearTimeout(offlineFallback);
      unsubscribe();
    };
  }, []);

  // Exact distance in meters (avoids 10m rounding loss when tracking live walking movement)
  const gpsDistanceMeters = (lat1, lon1, lat2, lon2) => {
    if (!Number.isFinite(lat1) || !Number.isFinite(lon1) || !Number.isFinite(lat2) || !Number.isFinite(lon2)) return 999999;
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  // Unified high-accuracy GPS saver & continuous watcher (shared by background tracker and explicit GPS buttons)
  const persistUserLocation = (coords, forceWrite = false) => {
    if (!coords || !Number.isFinite(Number(coords.lat)) || !Number.isFinite(Number(coords.lng))) return;
    const lat = Number(coords.lat);
    const lng = Number(coords.lng);
    if ((lat === 0 && lng === 0) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
    const loc = {
      lat,
      lng,
      accuracy: Number.isFinite(Number(coords.accuracy)) ? Math.round(Number(coords.accuracy)) : null,
      heading: Number.isFinite(Number(coords.heading)) ? Math.round(Number(coords.heading)) : null,
      speed: Number.isFinite(Number(coords.speed)) ? Number(coords.speed.toFixed(2)) : null,
      updatedAt: Date.now(),
    };
    saveCachedGps(loc);
    setGpsCoords(loc);
    setGpsStatus('green');

    if (db && user?.uid && !isAdmin && localStorage.getItem('tp_admin_session') !== 'true') {
      const prev = lastSavedGpsRef.current;
      const distM = (prev.time > 0) ? gpsDistanceMeters(prev.lat, prev.lng, loc.lat, loc.lng) : 999999;
      const elapsedMs = Date.now() - prev.time;
      // Live real-time update whenever user moves >= 8m OR >= 12s elapsed (or forced)
      if (forceWrite || prev.time === 0 || distM >= 8 || elapsedMs >= 12000) {
        lastSavedGpsRef.current = { lat: loc.lat, lng: loc.lng, time: Date.now() };
        const profileRef = doc(db, 'artifacts', appId, 'public', 'data', 'user_data', user.uid);
        setDoc(profileRef, { lastLocation: loc, lastActive: Date.now() }, { merge: true }).catch(() => {});
      }
    }
  };

  const stopLiveGpsWatch = () => {
    if (gpsWatchIdRef.current !== null && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(gpsWatchIdRef.current); } catch {}
      gpsWatchIdRef.current = null;
    }
  };

  const startLiveGpsWatch = (restart = false) => {
    if (!navigator.geolocation) return;
    if (restart) stopLiveGpsWatch();
    if (gpsWatchIdRef.current !== null) return;
    try {
      gpsWatchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          persistUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            heading: pos.coords.heading,
            speed: pos.coords.speed,
          });
        },
        (err) => {
          if (err && err.code === 1) {
            try { localStorage.setItem(GPS_PERM_KEY, 'denied'); } catch {}
            stopLiveGpsWatch();
          } else {
            // Temporary signal loss/timeout indoors: allow clean restart
            stopLiveGpsWatch();
          }
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
      );
    } catch {}
  };

  // Permission-aware automatic LIVE GPS tracking (follows device movement continuously; re-syncs when returning to app)
  useEffect(() => {
    if (!user || !db || !authReady) return;
    let cancelled = false;

    const fetchLiveAndWatch = (forceRestartWatch = false) => {
      if (cancelled || !navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (cancelled) return;
          persistUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            heading: pos.coords.heading,
            speed: pos.coords.speed,
          }, true);
          startLiveGpsWatch(forceRestartWatch);
        },
        (err) => {
          if (cancelled) return;
          if (err && err.code === 1) {
            try { localStorage.setItem(GPS_PERM_KEY, 'denied'); } catch {}
            stopLiveGpsWatch();
            return;
          }
          // Balanced accuracy fallback if GPS signal is weak indoors
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              if (cancelled) return;
              persistUserLocation({
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                accuracy: pos.coords.accuracy,
              }, true);
            },
            () => {},
            { enableHighAccuracy: false, timeout: 12000, maximumAge: 20000 }
          );
          startLiveGpsWatch(forceRestartWatch);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 3000 }
      );
    };

    const initTracking = async () => {
      if (!navigator.geolocation) return;
      const perm = await queryGpsPermission();
      const savedPerm = localStorage.getItem(GPS_PERM_KEY);
      if (cancelled) return;

      if (perm === 'denied' || savedPerm === 'denied') {
        return;
      }

      if (perm === 'granted') {
        try { localStorage.setItem(GPS_PERM_KEY, 'granted'); } catch {}
        fetchLiveAndWatch(false);
        return;
      }

      // On iOS Safari/PWA, navigator.permissions.query often returns 'unknown'/'prompt' even after Allow.
      // Calling getCurrentPosition + watchPosition keeps tracking REAL live device movement instead of freezing on cached home coords.
      if (savedPerm === 'granted') {
        fetchLiveAndWatch(false);
        return;
      }

      // First-time user: request permission once per session
      if (sessionStorage.getItem('tp_gps_prompted_session') === 'true') return;
      sessionStorage.setItem('tp_gps_prompted_session', 'true');
      fetchLiveAndWatch(false);
    };

    const onResume = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      if (localStorage.getItem(GPS_PERM_KEY) === 'granted') {
        fetchLiveAndWatch(true);
      }
    };

    initTracking();
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', onResume);
    window.addEventListener('online', onResume);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('focus', onResume);
      window.removeEventListener('online', onResume);
      stopLiveGpsWatch();
    };
  }, [user?.uid, authReady]);

  // Priority-0 Firestore subscriptions (core data needed immediately on open)
  useEffect(() => {
    if (!user || !db || !authReady) return;

    let firstTick = { locs: true };
    const profileRef = doc(db, 'artifacts', appId, 'public', 'data', 'user_data', user.uid);
    
    // Presence update routine
    const updatePresenceIfReal = () => {
       if (!navigator.onLine) return;
       const isG = localStorage.getItem('tp_is_guest') === 'true';
       const uName = localStorage.getItem(`tp_username_${user.uid}`);
       if (!isG && uName && uName !== 'ភ្ញៀវ') {
          setDoc(profileRef, { lastActive: Date.now(), status: 'online', username: uName }, { merge: true }).catch(()=>{});
       }
       if (localStorage.getItem('tp_admin_session') === 'true') {
          setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', 'admin_ramit_fixed_uid'), { lastActive: Date.now(), status: 'online', username: 'ADMIN' }, { merge: true }).catch(()=>{});
       }
    };
    
    updatePresenceIfReal();
    const presenceInterval = setInterval(updatePresenceIfReal, 30000); 

    // Subscribe to location items FIRST for fastest Home/Info render
    const unsubLocations = onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'user_admin_data'), snap => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (data.length === 0 && snap.metadata?.fromCache) return;

      if (firstTick.locs) {
          firstTick.locs = false;
          if (data.length === 0) {
              const c = loadFastCacheSync('locations', [], 'tp_cache_locations');
              if (Array.isArray(c) && c.length > 0) return;
          }
      }

      liveLoadedRef.current.locations = true;
      setLocations(data);
      setIsFetchingData(false);
      saveFastCache('locations', data, stripHeavyLocations, 'tp_cache_locations', 250);
    }, () => { setIsFetchingData(false); });

    // Subscribe to active user profile
    const unsubProfile = onSnapshot(profileRef, (snap) => {
      if (snap.exists()) {
        const udata = snap.data();
        const savedName = localStorage.getItem(`tp_username_${user.uid}`);
        if (!udata.username && savedName && savedName !== 'ភ្ញៀវ') {
            udata.username = savedName;
            setDoc(profileRef, { username: savedName }, { merge: true }).catch(()=>{});
        }

        setProfile(udata);
        saveFastCache(`profile_${user.uid}`, udata, null, null, 400);
        
        if (localStorage.getItem('tp_admin_session') !== 'true') {
          setIsAdmin(false);
        }
        
        if (udata.forceLogout === true) {
           updateDoc(profileRef, { forceLogout: false }).catch(()=>{});
           localStorage.clear();
           sessionStorage.clear();
           showToast('គណនីរបស់អ្នកត្រូវបានលុបចេញពីប្រព័ន្ធទាំងស្រុង!', 'error', 6000);
           signOut(auth).catch(()=>{});
           setUser(null);
           setCurrentPage('gateway');
        }

        if (udata.username && udata.username !== 'ភ្ញៀវ') {
          localStorage.setItem(`tp_username_${user.uid}`, udata.username);
        }
      } else {
        const savedName = localStorage.getItem(`tp_username_${user.uid}`) || '';
        const isG = localStorage.getItem('tp_is_guest') === 'true';
        if (savedName && savedName !== 'ភ្ញៀវ' && !isG) {
          setProfile(prev => ({
             ...prev,
             username: savedName,
             uid: user.uid,
             isBanned: false,
             warnings: 0,
             role: 'user'
          }));
          setDoc(profileRef, {
            username: savedName,
            avatar: 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
            uid: user.uid,
            timestamp: Date.now(),
            isBanned: false,
            warnings: 0,
            role: 'user'
          }, { merge: true }).catch(()=>{});
        }
      }
    }, () => {});

    // Subscribe to system notifications (scoped to this user + 'all' broadcasts for non-admins to save bandwidth!)
    const notifCol = collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications');
    const notifTarget = isAdmin
      ? notifCol
      : query(notifCol, where('targetId', 'in', [user.uid, 'all']));
    const unsubNotif = onSnapshot(notifTarget, snap => {
      const mt = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      mt.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      liveLoadedRef.current.notifications = true;
      setNotifications(mt);
      saveFastCache('notifications', mt.slice(0, 120), null, null, 350);
    }, () => {});

    // Subscribe to user local Pinned Bookmarks
    const unsubFavs = onSnapshot(collection(db, 'artifacts', appId, 'users', user.uid, 'favorites'), snap => {
      const favMap = {};
      snap.docs.forEach(d => { favMap[d.id] = true; });
      setFavorites(favMap);
      saveFastCache('favorites', favMap, null, null, 400);
    }, () => {});
    
    // Fetch regions map
    const configRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'regions');
    const unsubConfig = onSnapshot(configRef, async (snap) => {
        if (snap.exists() && snap.data()?.data) {
           const d = snap.data().data;
           setDbRegions(d);
           saveFastCache('regions', d, null, 'tp_cache_regions', 500);
        }
        else if (!snap.exists() && !snap.metadata?.fromCache && navigator.onLine) {
           try {
              const serverSnap = await getDocFromServer(configRef).catch(() => null);
              if (serverSnap && serverSnap.exists() && serverSnap.data()?.data) {
                 const sd = serverSnap.data().data;
                 setDbRegions(sd);
                 saveFastCache('regions', sd, null, 'tp_cache_regions', 500);
              } else if (serverSnap && !serverSnap.exists()) {
                 await setDoc(configRef, { data: DEFAULT_REGIONS }, { merge: true });
                 setDbRegions(DEFAULT_REGIONS);
              }
           } catch(e){}
        }
    }, () => {
        const c = loadFastCacheSync('regions', null, 'tp_cache_regions');
        if (c) setDbRegions(c);
    });

    // Load Dynamic Settings & Custom Theme/Logo configuration from Firestore
    const themeRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme');
    const unsubTheme = onSnapshot(themeRef, (snap) => {
        if (snap.exists()) {
           const sdata = snap.data();
           const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
           if (sdata.cosmicTheme !== undefined) { setCosmicTheme(sdata.cosmicTheme); safeSet('tp_cosmic', sdata.cosmicTheme); }
           if (sdata.chatFeatureEnabled !== undefined) { setChatFeatureEnabled(sdata.chatFeatureEnabled); safeSet('tp_chat_enabled', sdata.chatFeatureEnabled); }
           if (sdata.boostModeEnabled !== undefined) { setBoostModeEnabled(sdata.boostModeEnabled); safeSet('tp_boost_enabled', sdata.boostModeEnabled); }
           if (sdata.boostFeatureRemoved !== undefined) { setBoostFeatureRemoved(sdata.boostFeatureRemoved); safeSet('tp_boost_removed', sdata.boostFeatureRemoved); }
           if (sdata.customBg !== undefined) { setCustomBg(sdata.customBg || '#f8fafc'); safeSet('tp_cache_customBg', sdata.customBg || '#f8fafc'); }
           if (sdata.appLogo !== undefined) { setAppLogo(sdata.appLogo || ''); safeSet('tp_cache_appLogo', sdata.appLogo || ''); }
           if (sdata.gatewayBg !== undefined) { setGatewayBg(sdata.gatewayBg || ''); safeSet('tp_cache_gatewayBg', sdata.gatewayBg || ''); }
           if (sdata.homeBannerIcon !== undefined) { setHomeBannerIcon(sdata.homeBannerIcon || ''); safeSet('tp_cache_homeBannerIcon', sdata.homeBannerIcon || ''); }
        }
    }, () => {});

    // Listen to visitor stats
    const unsubStats = onSnapshot(doc(db, 'artifacts', appId, 'public', 'stats'), (snap) => {
        if (snap.exists()) {
          const st = snap.data();
          setAppStats(st);
          saveFastCache('stats', st, null, null, 500);
        }
    }, () => {});

    return () => { 
        clearInterval(presenceInterval); 
        unsubProfile(); unsubLocations(); unsubNotif(); unsubFavs(); unsubConfig(); unsubTheme(); unsubStats();
    };
  }, [user, authReady, fbAuthUid, isAdmin]);

  // Priority-1 heavy collections (deferred briefly on Home/Info so core locations load at full speed even on weak signal)
  const needsSecondaryNow = isAdmin || ['reports', 'chat', 'admin', 'account'].includes(currentView);
  const [secondaryEnabled, setSecondaryEnabled] = useState(needsSecondaryNow);
  useEffect(() => {
    if (needsSecondaryNow && !secondaryEnabled) {
      setSecondaryEnabled(true);
      return;
    }
    if (secondaryEnabled) return;
    const delay = isSlowConnection() ? 2200 : 800;
    const t = setTimeout(() => setSecondaryEnabled(true), delay);
    return () => clearTimeout(t);
  }, [needsSecondaryNow, secondaryEnabled]);

  useEffect(() => {
    if (!user || !db || !authReady || !secondaryEnabled) return;
    let firstTick = { users: true, chats: true, targets: true };

    const unsubAllUsers = onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'user_data'), snap => {
       const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
       if (firstTick.users) {
           firstTick.users = false;
           if (data.length === 0) {
               const c = loadFastCacheSync('users', [], 'tp_cache_users');
               if (Array.isArray(c) && c.length > 0) return;
           }
       }
       liveLoadedRef.current.users = true;
       setUsersList(data);
       saveFastCache('users', data, stripHeavyUsers, 'tp_cache_users', 500);
    }, () => {});

    const unsubChats = onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA'), snap => {
      const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      msgs.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0)); 
      if (firstTick.chats) {
         firstTick.chats = false;
         if (msgs.length === 0) {
             const c = loadFastCacheSync('chats', [], 'tp_cache_chats');
             if (Array.isArray(c) && c.length > 0) return;
         }
      }
      liveLoadedRef.current.chats = true;
      setChats(msgs);
      saveFastCache('chats', msgs, stripHeavyChats, 'tp_cache_chats', 700);
      
      const amIAdmin = localStorage.getItem('tp_admin_session') === 'true';
      const myCheckId = amIAdmin ? 'admin_ramit_fixed_uid' : user.uid;
      const isMuted = localStorage.getItem('tp_sound_muted') === 'true';

      if (previousChatCount.current > 0 && msgs.length > previousChatCount.current) {
         const lastMsg = msgs[msgs.length - 1];
         if (lastMsg.userId !== myCheckId && (lastMsg.target === myCheckId || lastMsg.target === user.uid || lastMsg.target === 'all')) {
             if (!isMuted) {
                 playPingSound();
             }
         }
      }
      previousChatCount.current = msgs.length;
    }, () => {});

    const unsubTargets = onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'chat_targets'), snap => {
      if (!snap.empty) {
        const trg = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        trg.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        if (firstTick.targets) {
           firstTick.targets = false;
           if (trg.length === 0) {
               const c = loadFastCacheSync('chatTargets', [], 'tp_cache_chatTargets');
               if (Array.isArray(c) && c.length > 0) return;
           }
        }
        liveLoadedRef.current.chatTargets = true;
        setChatTargets(trg);
        saveFastCache('chatTargets', trg, null, 'tp_cache_chatTargets', 900);
      }
    }, () => {});

    return () => { unsubAllUsers(); unsubChats(); unsubTargets(); };
  }, [user, authReady, fbAuthUid, secondaryEnabled]);

  // Admin-only listeners (and appeals for banned users) so regular users don't waste bandwidth downloading logs
  useEffect(() => {
    if (!user || !db || !authReady) return;
    if (!isAdmin && !profile?.isBanned) return;

    const unsubs = [];
    if (isAdmin) {
      unsubs.push(onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'cyber_logs'), snap => {
        const lg = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        lg.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        setCyberLogs(lg);
        saveFastCache('cyberLogs', lg.slice(0, 250), null, null, 500);
      }, () => {}));

      unsubs.push(onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'user_activity_logs'), snap => {
        const acts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        acts.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        liveLoadedRef.current.activityLogs = true;
        setActivityLogs(acts);
      }, () => {}));
    }

    if (isAdmin || profile?.isBanned) {
      unsubs.push(onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'appeals'), snap => {
        setAppeals(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      }, () => {}));
    }

    return () => { unsubs.forEach(fn => { try { fn(); } catch {} }); };
  }, [user, authReady, fbAuthUid, isAdmin, profile?.isBanned]);

  // Handle Contacts and Friend Requests Separately based on isAdmin Role
  useEffect(() => {
    if (!user || !db || !authReady) return;
    const targetRefId = isAdmin ? 'admin_ramit_fixed_uid' : user.uid;
    
    const unsubMyContacts = onSnapshot(collection(db, 'artifacts', appId, 'users', targetRefId, 'contacts'), snap => {
       setMyContacts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, () => {});

    const unsubFriendRequests = onSnapshot(collection(db, 'artifacts', appId, 'users', targetRefId, 'friend_requests'), snap => {
       setFriendRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, () => {});
    
    return () => { unsubMyContacts(); unsubFriendRequests(); };
  }, [user, isAdmin, db, appId, authReady]);

  // Compute unread badge counts targeting user or admin (including broadcast targetId: 'all')
  const myNotifications = useMemo(() => {
    if (!user) return [];
    const dismissedSet = new Set(dismissedNotifIds || []);
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return (notifications || []).filter(n => {
        if (!n || dismissedSet.has(n.id)) return false;
        if (n.targetId === user.uid) return true;
        if (!isAdmin && n.targetId === 'all' && (!n.timestamp || n.timestamp >= thirtyDaysAgo)) return true;
        if (isAdmin && n.targetId === 'admin_ramit_fixed_uid') return true;
        if (isAdmin && (chatTargets || []).some(t => t.id === n.targetId)) return true;
        return false;
    });
  }, [notifications, user, isAdmin, chatTargets, dismissedNotifIds]);

  const dismissNotification = async (n) => {
    if (!n || !n.id) return;
    const next = [...new Set([...(dismissedNotifIds || []), n.id])].slice(-250);
    setDismissedNotifIds(next);
    try { localStorage.setItem('tp_dismissed_notifs', JSON.stringify(next)); } catch {}
    // Only delete personal notification docs from Firestore; keep shared 'all' broadcasts intact for other users
    if (db && (n.targetId !== 'all' || isAdmin)) {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_notifications', n.id)).catch(() => {});
    }
  };

  const knownNotifIdsRef = useRef((() => {
    try {
      const raw = localStorage.getItem('tp_seen_notif_ids');
      const arr = raw ? JSON.parse(raw) : null;
      return Array.isArray(arr) ? new Set(arr) : null;
    } catch { return null; }
  })());
  const knownActivityIdsRef = useRef(null);

  // Play notification sound + vibrate + native notification + toast when a new message arrives (when NOT muted)
  useEffect(() => {
    if (!myNotifications) return;
    if (!liveLoadedRef.current.notifications) return;
    if (knownNotifIdsRef.current === null) {
      const initialSet = new Set(myNotifications.map(n => n.id));
      knownNotifIdsRef.current = initialSet;
      if (liveLoadedRef.current.notifications) {
        try { localStorage.setItem('tp_seen_notif_ids', JSON.stringify([...initialSet].slice(-250))); } catch {}
      }
      return;
    }
    const newlyArrived = myNotifications.filter(n => !knownNotifIdsRef.current.has(n.id));
    if (newlyArrived.length > 0) {
      newlyArrived.forEach(n => knownNotifIdsRef.current.add(n.id));
      try { localStorage.setItem('tp_seen_notif_ids', JSON.stringify([...knownNotifIdsRef.current].slice(-250))); } catch {}
      // Only trigger sound for messages received recently (within 24h)
      const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
      const fresh = newlyArrived.filter(n => !n.timestamp || n.timestamp >= dayAgo);
      const latest = fresh[0];
      if (!latest) return;
      const muted = isSoundMuted || localStorage.getItem('tp_sound_muted') === 'true';
      if (!muted) {
        playPingSound();
        try { if (navigator.vibrate) navigator.vibrate([220, 100, 220]); } catch (e) {}
        // Trigger system notification when permission is granted (works on iOS 16.4+ PWA & Android/Desktop)
        try {
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            const notifTitle = safeStr(latest.title) || '📢 សារថ្មី';
            const notifBody = safeStr(latest.msg);
            const notifIcon = (appLogo && (appLogo.startsWith('data:') || appLogo.startsWith('http') || appLogo.startsWith('/'))) ? appLogo : '/pwa-192x192.png';
            const opts = { body: notifBody, icon: notifIcon, badge: notifIcon, tag: latest.id, silent: false };
            if (navigator.serviceWorker && navigator.serviceWorker.ready) {
              navigator.serviceWorker.ready.then(reg => {
                if (reg && typeof reg.showNotification === 'function') reg.showNotification(notifTitle, opts).catch(() => {});
                else new Notification(notifTitle, opts);
              }).catch(() => {});
            } else {
              new Notification(notifTitle, opts);
            }
          }
        } catch {}
        showToast(`📩 ${safeStr(latest.title)}: ${safeStr(latest.msg)}`, 'info', 4500);
      }
    }
  }, [myNotifications, isSoundMuted]);

  // Real-time Admin alert for ANY user activity inside the app
  useEffect(() => {
    if (!activityLogs || !liveLoadedRef.current.activityLogs) return;
    if (knownActivityIdsRef.current === null) {
      knownActivityIdsRef.current = new Set(activityLogs.map(a => a.id));
      return;
    }
    const newlyLogged = activityLogs.filter(a => !knownActivityIdsRef.current.has(a.id));
    if (newlyLogged.length > 0) {
      newlyLogged.forEach(a => knownActivityIdsRef.current.add(a.id));
      if (isAdmin) {
        const latest = newlyLogged[0];
        const muted = isSoundMuted || localStorage.getItem('tp_sound_muted') === 'true';
        if (!muted) {
          playPingSound();
          showToast(`🔔 ${safeStr(latest.userName)}: ${safeStr(latest.actionType)}${latest.targetTitle ? ' — ' + safeStr(latest.targetTitle) : ''}`, 'info', 4000);
        }
      }
    }
  }, [activityLogs, isAdmin, isSoundMuted]);

  // Update Messenger-style red badge on Home Screen icon (PWA App Badge + SW Badge + Favicon + Title)
  useEffect(() => {
    try {
      const muted = isSoundMuted || localStorage.getItem('tp_sound_muted') === 'true';
      const count = muted ? 0 : myNotifications.length;
      if ('setAppBadge' in navigator && typeof navigator.setAppBadge === 'function') {
        const p = count > 0 ? navigator.setAppBadge(count) : navigator.clearAppBadge();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
      if (navigator.serviceWorker) {
        if (navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'SET_BADGE', count });
        }
        navigator.serviceWorker.ready?.then(reg => {
          reg?.active?.postMessage({ type: 'SET_BADGE', count });
        }).catch(() => {});
      }
      updateWebAppIconBadge(count, appLogo);
    } catch (e) {}
  }, [myNotifications, appLogo, language, isSoundMuted]);
  const myChatId = isAdmin ? 'admin_ramit_fixed_uid' : (user?.uid || 'guest_uid');
  const myChatName = isAdmin ? 'ADMIN-PAGE' : profile?.username;
  const myChatAvatar = isAdmin ? (usersList.find(u => u.id === 'admin_ramit_fixed_uid')?.avatar || profile?.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png') : profile?.avatar;

  useEffect(() => {
      if (!db || !user || !authReady || myChatId === 'guest_uid') return;
      const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'calls'), where('targetId', '==', myChatId), where('status', '==', 'calling'));
      const unsub = onSnapshot(q, snapshot => {
          snapshot.docChanges().forEach(change => {
              if (change.type === 'added') {
                  const callData = change.doc.data();
                  if (Date.now() - callData.timestamp < 60000) { // Ignore ghost calls older than 60s
                      setIncomingCall({ id: change.doc.id, ...callData });
                      playPingSound();
                  }
              }
          });
      }, (error) => { console.warn("Incoming call listener error:", error.code); });
      return () => unsub();
  }, [db, user, myChatId, authReady]);

  const toggleMic = () => {
      if (localStreamRef.current) {
          const audioTrack = localStreamRef.current.getAudioTracks()[0];
          if (audioTrack) {
              audioTrack.enabled = !audioTrack.enabled;
              setCallState(prev => ({ ...prev, isMicOn: audioTrack.enabled }));
          }
      }
  };

  const toggleCamera = () => {
      if (localStreamRef.current) {
          const videoTrack = localStreamRef.current.getVideoTracks()[0];
          if (videoTrack) {
              videoTrack.enabled = !videoTrack.enabled;
              setCallState(prev => ({ ...prev, isCameraOn: videoTrack.enabled }));
          }
      }
  };

  const toggleSpeaker = () => {
      if (remoteVideoRef.current) {
          remoteVideoRef.current.muted = !remoteVideoRef.current.muted;
          setCallState(prev => ({ ...prev, isSpeakerOn: !remoteVideoRef.current.muted }));
      }
  };

  const triggerChatFlow = async (loc) => {
      if (!chatFeatureEnabled && !isAdmin) {
          showToast('មុខងារឆាតត្រូវបានបិទជាបណ្តោះអាសន្នដោយ Admin', 'error');
          return;
      }
      if (!user || (profile?.username === 'ភ្ញៀវ' && !isAdmin)) {
          showToast('សូមចុះឈ្មោះគណនីជាមុនសិន មុននឹងអាចឆាតបាន', 'error');
          setCurrentView('account');
          setSelectedLocation(null);
          return;
      }
      const targetId = loc.authorUid;
      if (!targetId || targetId === 'guest_uid') {
          showToast('មិនអាចឆាតទៅកាន់ម្ចាស់ទីតាំងនេះបានទេ', 'error');
          return;
      }
      if (targetId === myChatId) {
          showToast('នេះជាទីតាំងដែលអ្នកបានបញ្ចូលដោយខ្លួនឯង', 'info');
          return;
      }
      
      showToast('កំពុងបើកបន្ទប់ឆាត...', 'info', 1000);
      const targetUser = {
          id: targetId,
          label: loc.author || 'ម្ចាស់ទីតាំង',
          avatar: 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
          isPrivate: true,
          role: 'ម្ចាស់ទីតាំង',
          district: loc.district || 'ផ្សេងៗ'
      };
      if (db) {
          await setDoc(doc(db, 'artifacts', appId, 'users', myChatId, 'contacts', targetId), {
              ...targetUser,
              timestamp: Date.now()
          }, { merge: true }).catch(()=>{});
      }
      setActiveChatUser(targetUser);
      setCurrentView('chat');
      setSelectedLocation(null);
  };

  const handleDirectSendLocation = async (loc) => {
      if (!chatFeatureEnabled && !isAdmin) {
          showToast('មុខងារផ្ញើសារត្រូវបានបិទជាបណ្តោះអាសន្ន', 'error');
          return;
      }
      if (!user || (profile?.username === 'ភ្ញៀវ' && !isAdmin)) {
          showToast('សូមចុះឈ្មោះគណនីជាមុនសិន ដើម្បីផ្ញើទីតាំងបាន', 'error');
          setCurrentView('account');
          setSelectedLocation(null);
          return;
      }
      const targetId = loc.authorUid;
      if (!targetId || targetId === 'guest_uid') {
          showToast('មិនអាចផ្ញើទីតាំងទៅកាន់ម្ចាស់ទិន្នន័យនេះបានទេ (គ្មានគណនី)', 'error');
          return;
      }
      if (targetId === myChatId) {
          showToast('នេះជាទីតាំងរបស់អ្នកផ្ទាល់', 'info');
          return;
      }

      const executeSend = (coords) => {
          if (!db) return showToast('មិនអាចផ្ញើទីតាំងបានទេក្នុង Sandbox Mode', 'info');
          
          showToast('កំពុងបញ្ជូនទីតាំងទៅកាន់ម្ចាស់ទិន្នន័យ...', 'info', 1000);
          
          addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA'), {
             msgType: 'location',
             senderCoords: { lat: coords.lat, lng: coords.lng },
             mapUrl: `https://www.google.com/maps?q=${coords.lat},${coords.lng}`,
             targetName: loc.author || 'ម្ចាស់ទីតាំង',
             target: targetId,
             userId: myChatId,
             userName: myChatName,
             seen: false,
             timestamp: Date.now()
          }).then(() => {
             showToast('បានផ្ញើទីតាំង GPS ទៅកាន់ម្ចាស់ទិន្នន័យជោគជ័យ ✅', 'success', 4000);
             
             // អាប់ដេតបញ្ជីទំនាក់ទំនងដោយស្វ័យប្រវត្តិ
             setDoc(doc(db, 'artifacts', appId, 'users', myChatId, 'contacts', targetId), {
                id: targetId,
                label: loc.author || 'ម្ចាស់ទីតាំង',
                avatar: 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
                isPrivate: true,
                role: 'ម្ចាស់ទីតាំង',
                district: loc.district || 'ផ្សេងៗ',
                timestamp: Date.now()
             }, { merge: true }).catch(()=>{});

          }).catch(()=>{
             showToast('មានបញ្ហាក្នុងការផ្ញើទីតាំង', 'error');
          });
      };

      if (gpsCoords) {
          executeSend(gpsCoords);
      } else {
          showToast('កំពុងស្វែងរកទីតាំងរបស់អ្នក (GPS)...', 'info', 2000);
          if (navigator.geolocation) {
               navigator.geolocation.getCurrentPosition(
                   (pos) => {
                       const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
                       persistUserLocation(coords, true);
                       startLiveGpsWatch();
                       executeSend(coords);
                   },
                   () => showToast('សូមអនុញ្ញាតសិទ្ធិប្រើប្រាស់ Location (GPS) ជាមុនសិន', 'error'),
                   { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
               );
           } else {
               showToast('ឧបករណ៍របស់អ្នកមិនគាំទ្រ GPS ទេ', 'error');
           }
      }
  };

  const endRealCall = async () => {
      if (callIdRef.current && db) {
          await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'calls', callIdRef.current), { status: 'ended' }).catch(()=>{});
      }
      if (peerConnectionRef.current) {
          peerConnectionRef.current.close();
          peerConnectionRef.current = null;
      }
      if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach(track => track.stop());
          localStreamRef.current = null;
      }
      if (callDurationTimerRef.current) {
          clearInterval(callDurationTimerRef.current);
          callDurationTimerRef.current = null;
      }
      if (window.unsubCallVars) {
          if (window.unsubCallVars.unsubCall) window.unsubCallVars.unsubCall();
          if (window.unsubCallVars.unsubIce) window.unsubCallVars.unsubIce();
          window.unsubCallVars = null;
      }
      setCallState({ isActive: false, status: 'idle', duration: 0 });
      callIdRef.current = null;
  };

  const startRealCall = async (targetUser, isVideoCall) => {
     if (!targetUser) return;
     if (!db) return showToast('មិនអាចខលបានទេក្នុង Sandbox Mode (គ្មាន Database)', 'error');
     try {
         const stream = await navigator.mediaDevices.getUserMedia({ video: isVideoCall, audio: true });
         localStreamRef.current = stream;
         
         const pc = new RTCPeerConnection({
             iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }]
         });
         peerConnectionRef.current = pc;

         stream.getTracks().forEach(track => pc.addTrack(track, stream));

         pc.ontrack = event => {
             if (remoteVideoRef.current) {
                 remoteVideoRef.current.srcObject = event.streams[0];
             }
         };

         const callDocRef = doc(collection(db, 'artifacts', appId, 'public', 'data', 'calls'));
         callIdRef.current = callDocRef.id;

         pc.onicecandidate = event => {
             if(event.candidate) {
                 addDoc(collection(callDocRef, 'callerCandidates'), event.candidate.toJSON());
             }
         };

         const offer = await pc.createOffer();
         await pc.setLocalDescription(offer);

         await setDoc(callDocRef, {
             offer: { type: offer.type, sdp: offer.sdp },
             callerId: myChatId,
             callerName: myChatName,
             callerAvatar: myChatAvatar,
             targetId: targetUser.id,
             isVideo: isVideoCall,
             status: 'calling',
             timestamp: Date.now()
         });

         setCallState({ 
             isActive: true, status: 'calling', duration: 0, 
             isVideo: isVideoCall, isMicOn: true, isCameraOn: isVideoCall, isSpeakerOn: true,
             peerInfo: targetUser 
         });

         const unsubCall = onSnapshot(callDocRef, snapshot => {
             const data = snapshot.data();
             if(!pc.currentRemoteDescription && data?.answer) {
                 const answerDescription = new RTCSessionDescription(data.answer);
                 pc.setRemoteDescription(answerDescription);
                 setCallState(prev => ({...prev, status: 'connected'}));
                 
                 callDurationTimerRef.current = setInterval(() => {
                     setCallState(p => ({...p, duration: p.duration + 1}));
                 }, 1000);
             }
             if(data?.status === 'ended' || data?.status === 'rejected') {
                 endRealCall();
                 if (data?.status === 'rejected') showToast('ការហៅត្រូវបានបដិសេធ', 'error');
             }
         }, (err) => { console.warn("Call doc error:", err.code); });

         const unsubIce = onSnapshot(collection(callDocRef, 'calleeCandidates'), snapshot => {
             snapshot.docChanges().forEach(change => {
                 if(change.type === 'added') {
                     const candidate = new RTCIceCandidate(change.doc.data());
                     pc.addIceCandidate(candidate);
                 }
             });
         }, (err) => { console.warn("ICE error:", err.code); });

         window.unsubCallVars = { unsubCall, unsubIce };

     } catch (e) {
         showToast('សូមអនុញ្ញាតសិទ្ធិប្រើប្រាស់ Camera & Mic', 'error');
     }
  };

  const acceptIncomingCall = async () => {
      if (!incomingCall) return;
      const callId = incomingCall.id;
      const callData = incomingCall;
      setIncomingCall(null);
      
      try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: callData.isVideo, audio: true });
          localStreamRef.current = stream;

          const pc = new RTCPeerConnection({
             iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }]
          });
          peerConnectionRef.current = pc;

          stream.getTracks().forEach(track => pc.addTrack(track, stream));

          pc.ontrack = event => {
             if (remoteVideoRef.current) {
                 remoteVideoRef.current.srcObject = event.streams[0];
             }
          };

          const callDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'calls', callId);
          callIdRef.current = callId;

          pc.onicecandidate = event => {
             if(event.candidate) {
                 addDoc(collection(callDocRef, 'calleeCandidates'), event.candidate.toJSON());
             }
          };

          await pc.setRemoteDescription(new RTCSessionDescription(callData.offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          await updateDoc(callDocRef, {
              answer: { type: answer.type, sdp: answer.sdp },
              status: 'connected'
          });

          setCallState({ 
              isActive: true, status: 'connected', duration: 0, 
              isVideo: callData.isVideo, isMicOn: true, isCameraOn: callData.isVideo, isSpeakerOn: true,
              peerInfo: { label: callData.callerName, avatar: callData.callerAvatar }
          });

          callDurationTimerRef.current = setInterval(() => {
              setCallState(p => ({...p, duration: p.duration + 1}));
          }, 1000);

          const unsubCall = onSnapshot(callDocRef, snapshot => {
              const data = snapshot.data();
              if(data?.status === 'ended') {
                  endRealCall();
              }
          }, (err) => { console.warn("Call doc error:", err.code); });

          const unsubIce = onSnapshot(collection(callDocRef, 'callerCandidates'), snapshot => {
              snapshot.docChanges().forEach(change => {
                  if(change.type === 'added') {
                      const candidate = new RTCIceCandidate(change.doc.data());
                      pc.addIceCandidate(candidate);
                  }
              });
          }, (err) => { console.warn("ICE error:", err.code); });

          window.unsubCallVars = { unsubCall, unsubIce };

      } catch (e) {
          showToast('បរាជ័យក្នុងការភ្ជាប់ Media Devices', 'error');
          rejectIncomingCall(callId);
      }
  };

  const rejectIncomingCall = async (idToReject = null) => {
      const id = idToReject || incomingCall?.id;
      if (id && db) {
          await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'calls', id), { status: 'rejected' }).catch(()=>{});
      }
      setIncomingCall(null);
  };

  useEffect(() => {
      if (callState.isActive && localVideoRef.current && localStreamRef.current) {
          localVideoRef.current.srcObject = localStreamRef.current;
      }
  }, [callState.isActive, callState.isVideo, callState.isCameraOn]);

  // Handle live geolocation capture
  const handleGPS = () => {
     setGpsStatus('loading');
     if (navigator.geolocation) {
         navigator.geolocation.getCurrentPosition(
             (pos) => {
                 persistUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }, true);
                 startLiveGpsWatch();
                 showToast('ចាប់ទីតាំងបានជោគជ័យ', 'success');
             },
             (err) => {
                 if (err && err.code === 1) {
                   try { localStorage.setItem(GPS_PERM_KEY, 'denied'); } catch {}
                 }
                 setGpsStatus('red');
                 showToast('សូមបើក Location ឧបករណ៍របស់អ្នក', 'error');
             },
             { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
         );
     } else {
         setGpsStatus('red');
         showToast('ឧបករណ៍របស់អ្នកមិនគាំទ្រ GPS ទេ', 'error');
     }
  };

  // Toggle Pinned Location shortcut
  const toggleFavorite = async (locationId) => {
    if (!user || !db) return;
    const favDocRef = doc(db, 'artifacts', appId, 'users', user.uid, 'favorites', locationId);
    const locRef = doc(db, 'artifacts', appId, 'public', 'data', 'user_admin_data', locationId);
    const targetLoc = (locations || []).find(l => l && l.id === locationId);
    const wasFav = !!favorites[locationId];
    try {
      if (wasFav) {
         await deleteDoc(favDocRef);
         await updateDoc(locRef, { likes: increment(-1) });
      } else {
         await setDoc(favDocRef, { timestamp: Date.now() });
         await updateDoc(locRef, { likes: increment(1) });
      }
      logUserAction('action_pin', wasFav ? 'ដក Pin ទីតាំង' : 'Pin រក្សាទុកទីតាំង', safeStr(targetLoc?.title || locationId));
    } catch (e) {}
  };

  // Helper to log user action, GPS, and notify Admin (Point 1)
  const logUserAction = async (category, actionType, targetTitle = '', targetPhone = '') => {
    try {
      if (!db) return;
      if (isAdmin || localStorage.getItem('tp_admin_session') === 'true') return;
      // Never prompt for geolocation during background analytics/navigation; use already-captured GPS coords
      const coords = gpsCoordsRef.current || readCachedGps();
      const actorName = profile?.username || (user?.uid ? localStorage.getItem(`tp_username_${user.uid}`) : '') || 'ភ្ញៀវ';
      const now = Date.now();
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_activity_logs'), {
        category,
        actionType,
        targetTitle,
        targetPhone,
        userId: user?.uid || 'guest_uid',
        userName: actorName,
        device: getDeviceInfo(),
        coords: coords || null,
        timestamp: now
      });
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), {
        targetId: 'admin_ramit_fixed_uid',
        title: `🔔 ${actorName}: ${actionType}`,
        msg: `${targetTitle ? targetTitle : 'សកម្មភាពក្នុងកម្មវិធី'}${targetPhone ? ` (${targetPhone})` : ''}`,
        type: 'info',
        timestamp: now
      }).catch(() => {});
    } catch (e) {}
  };

  // Automatically log when a user enters the app and when navigating across views
  const appEnteredRef = useRef(false);
  const lastViewLoggedRef = useRef(null);
  useEffect(() => {
    if (!db || currentPage !== 'app' || isAdmin || localStorage.getItem('tp_admin_session') === 'true') return;
    if (!appEnteredRef.current) {
      appEnteredRef.current = true;
      lastViewLoggedRef.current = currentView;
      logUserAction('app_enter', 'ចូលប្រើកម្មវិធី', 'បានចូលទៅក្នុងកម្មវិធី Web App');
    } else if (lastViewLoggedRef.current !== currentView) {
      lastViewLoggedRef.current = currentView;
      const viewLabels = {
        home: 'ទំព័រដើម',
        info: 'ព័ត៌មាន',
        reports: 'របាយការណ៍',
        chat: 'ឆាត',
        account: 'គណនី'
      };
      logUserAction('view_nav', 'ចូលមើលទំព័រ', viewLabels[currentView] || currentView);
    }
  }, [currentPage, currentView, db, isAdmin]);

  // Profile signup processor
  const handleGatewayRegister = async (e) => {
    e.preventDefault();
    const finalizedUsername = regName.trim();
    if (!finalizedUsername) return showToast('សូមបញ្ជាក់ឈ្មោះគណនីរបស់អ្នក', 'error');

    // Prevent anyone from manually registering the reserved admin names
    const upperName = finalizedUsername.toUpperCase();
    if (upperName.includes('ADMIN') || upperName === 'ADMIN-SUPPORT' || upperName === 'ADMIN SUPPORT') {
        return showToast('ហាមឃាត់! ឈ្មោះដែលមានពាក្យ ADMIN ត្រូវបានរក្សាទុកសម្រាប់អភិបាលប្រព័ន្ធតែប៉ុណ្ណោះ។', 'error');
    }

    if (finalizedUsername.length < 2 || /(.)\1{2,}/.test(finalizedUsername)) {
        return showToast('ឈ្មោះមិនត្រឹមត្រូវ! (សូមប្រើឈ្មោះពិត ត្រកូល និងនាមឲ្យបានត្រឹមត្រូវ)', 'error');
    }
    
    localStorage.removeItem('tp_is_guest');
    localStorage.setItem(`tp_username_${user.uid}`, finalizedUsername);

    // Optimistic local state update to prevent UI flickering before database syncs
    setProfile(prev => ({
       ...prev,
       username: finalizedUsername,
       uid: user.uid,
       isBanned: false,
       warnings: 0,
       role: 'user'
    }));

    if (db && user) {
        setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', user.uid), {
          username: finalizedUsername,
          timestamp: Date.now(),
          lastActive: Date.now(),
          status: 'online',
          uid: user.uid,
          isBanned: false,
          warnings: 0,
          role: 'user'
        }, { merge: true }).catch(()=>{});

        // Point 4.1: Alert Admin on new user registration & log activity
        (async () => {
          let pos = gpsCoordsRef.current || readCachedGps();
          if (!pos && navigator.geolocation) {
            const perm = await queryGpsPermission();
            if (perm === 'granted') {
              pos = await new Promise(res => {
                navigator.geolocation.getCurrentPosition(
                  p => res({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
                  () => res(null),
                  { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 }
                );
              });
            }
          }
          if (pos) {
            persistUserLocation(pos, true);
          }
          // Log new user registration
          addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_activity_logs'), {
            category: 'new_user',
            actionType: 'ចុះឈ្មោះថ្មី',
            targetTitle: 'ចូលប្រើប្រាស់ Web App',
            userId: user.uid,
            userName: finalizedUsername,
            device: getDeviceInfo(),
            coords: pos,
            timestamp: Date.now()
          }).catch(()=>{});

          // Send direct alert notification to Admin
          addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), {
            targetId: 'admin_ramit_fixed_uid',
            title: '👤 មានអ្នកចុះឈ្មោះថ្មី!',
            msg: `សមាជិកថ្មី "${finalizedUsername}" បានចុះឈ្មោះចូលប្រើប្រាស់ Web App`,
            type: 'info',
            timestamp: Date.now()
          }).catch(()=>{});
        })();

        // ឡើង +1 ក្នុង "អ្នកចុះឈ្មោះប្រើប្រាស់" និង "អ្នកប្រើប្រាស់ទាំងអស់ + អ្នកចុចរំលង" តែពេលចុចចុះឈ្មោះដាក់ឈ្មោះប៉ុណ្ណោះ
        if (!localStorage.getItem(`tp_reg_counted_${user.uid}`)) {
          setDoc(doc(db, 'artifacts', appId, 'public', 'stats'), {
            registeredNewCount: increment(1)
          }, { merge: true }).catch(()=>{});
          localStorage.setItem(`tp_reg_counted_${user.uid}`, 'true');
        }
        sessionStorage.setItem('tp_reg_entry_counted', 'true');
    }
    showToast('ចុះឈ្មោះគណនីបានជោគជ័យ!');
    setShowRegModal(false);
    setCurrentPage('app');
    setCurrentView('home');
  };

  const handleGuestEntry = () => {
     localStorage.setItem('tp_is_guest', 'true');
     if (!profile?.username || profile?.username !== 'ភ្ញៀវ') {
        setProfile({
           username: 'ភ្ញៀវ',
           avatar: 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
           isBanned: false,
           warnings: 0,
           role: 'user'
        });
     }
     if (db) {
        setDoc(doc(db, 'artifacts', appId, 'public', 'stats'), {
           guestSkipCount: increment(1)
        }, { merge: true }).catch(()=>{});
        sessionStorage.setItem('tp_guest_entry_counted', 'true');
     }
     setCurrentPage('app');
     setCurrentView('home');
  };

  const startCamera = async () => {
    setIsCapturing(true);
    setAppealPhoto(null);
    try {
      const constraints = { video: { facingMode: 'user', width: 320, height: 240 } };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamObjectRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      showToast('កំពុងបើកកាមេរ៉ាស្កែនផ្ទៃមុខ...', 'info');
    } catch (e) {
      showToast('បរាជ័យក្នុងការបើកកាមេរ៉ាពិតប្រាកដ', 'error');
      setIsCapturing(false);
    }
  };

  const capturePhotoSnapshot = () => {
    if (!videoRef.current || !streamObjectRef.current) return;
    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 320;
      canvas.height = video.videoHeight || 240;
      const ctx = canvas.getContext('2d');
      
      // Fix left/right mirror issue (ថតស្តាំកុំដាក់ឆ្វេង)
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png');
      setAppealPhoto(dataUrl);
      
      if (streamObjectRef.current) {
        streamObjectRef.current.getTracks().forEach(track => track.stop());
      }
      streamObjectRef.current = null;
      setIsCapturing(false);
      showToast('ថតរូបបញ្ជាក់អត្តសញ្ញាណបានជោគជ័យ ✅');
    } catch (err) {
      showToast('មានបញ្ហាក្នុងការថតរូប', 'error');
    }
  };

  const cancelCameraStream = () => {
    if (streamObjectRef.current) {
      streamObjectRef.current.getTracks().forEach(track => track.stop());
    }
    streamObjectRef.current = null;
    setIsCapturing(false);
    setAppealPhoto(null);
  };

  const handleAppealClick = () => {
     if (!appealText.trim()) return showToast('សូមសរសេរព័រណានៃការសន្យារបស់អ្នក', 'error');
     if (!appealPhoto) return showToast('សូមថតរូបមុខដើម្បីបញ្ជាក់អត្តសញ្ញាណជាមុនសិន', 'error');
     setShowAppealConfirm(true);
  };

  const confirmAndSubmitAppeal = async () => {
     setShowAppealConfirm(false);
     showToast('កំពុងផ្ញើសំណើរសុំបើកគណនី...', 'info');
     try {
        if (db && user) {
           await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'appeals', user.uid), {
              userId: user.uid,
              username: profile.username || 'Unspecified User',
              text: appealText.trim(),
              photo: appealPhoto,
              timestamp: Date.now()
           });
        }
        showToast('បានផ្ញើសំណើរសុំបើកគណនីវិញដោយជោគជ័យ។', 'success', 5000);
        setAppealText('');
        setAppealPhoto(null);
     } catch (err) {
        showToast('មានបញ្ហាក្នុងការផ្ញើសំណើរ', 'error');
     }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!addForm.title.trim()) return showToast('សូមបញ្ចូលចំណងជើង ឬឈ្មោះទីតាំង', 'error');
    if (!addForm.image) return showToast('សូមបញ្ចូលរូបភាព', 'error');
    
    const validContacts = [];
    addForm.contacts.forEach(c => {
       const n = c.name.trim();
       if (n) {
          const phs = c.phones.map(p => p.trim()).filter(Boolean);
          if (phs.length > 0) {
             validContacts.push({ name: n, phones: phs, phone: phs[0] });
          }
       }
    });

    if (validContacts.length === 0) {
      return showToast('សូមបញ្ចូលឈ្មោះ និងលេខទូរស័ព្ទទំនាក់ទំនងយ៉ាងហោចណាស់ ១ ខ្សែ!', 'error');
    }

    setIsFormSubmitting(true);
    try {
      let submitData = { 
        title: safeStr(addForm.title),
        image: addForm.image || '',
        originalImage: addForm.image || '',
        coords: addForm.coords || null,
        mapUrl: safeStr(addForm.mapUrl),
        desc: safeStr(addForm.desc),
        category: safeStr(addForm.category, 'ឃុំ'),
        province: addForm.district === 'រតនមណ្ឌល' ? 'បាត់ដំបង' : safeStr(addForm.province),
        district: safeStr(addForm.district, 'រតនមណ្ឌល'),
        commune: safeStr(addForm.commune),
        village: safeStr(addForm.village),
        contacts: validContacts,
        role: safeStr(validContacts[0].name),
        phone: safeStr(validContacts[0].phone),
        author: safeStr(profile?.username, 'Admin'),
        authorUid: safeStr(user?.uid, 'guest_uid'),
        status: isAdmin ? 'approved' : 'pending',
        likes: 0,
        views: 0,
        timestamp: Date.now()
      };
      
      if (!db) {
         showToast('រក្សាទុកក្នុងទិន្នន័យបណ្តោះអាសន្នជោគជ័យ (Offline)');
         setIsAddModalOpen(false);
         setIsFormSubmitting(false);
         return;
      }

      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_admin_data'), submitData);
      
      if (isAdmin) {
        showToast('ទិន្នន័យត្រូវបានបញ្ចូលជោគជ័យ ✅');
      } else {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), {
            targetId: user?.uid || 'guest_uid',
            title: 'សំណើរជោគជ័យ', 
            msg: `សំណើរដែលអ្នកបានផ្ញើរត្រូវបានបញ្ជូន ហើយកំពុងរង់ចាំការត្រួតពិនិត្យពី Admin។`, 
            type: 'info', 
            timestamp: Date.now()
        }).catch(()=>{});
        showToast('សំណើររបស់អ្នកកំពុងរង់ចាំការត្រួតពិនិត្យពី Admin', 'info');
      }
      setIsAddModalOpen(false);
    } catch (err) {
      showToast('បរាជ័យក្នុងការបញ្ជូន: ' + err.message, 'error');
    }
    setIsFormSubmitting(false);
  };

  const setGPSForForm = () => {
      setIsFormFetchingGps(true);
      if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
              (pos) => {
                  const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
                  persistUserLocation(coords, true);
                  startLiveGpsWatch();
                  setAddForm(prev => ({
                     ...prev,
                     coords: { lat: coords.lat, lng: coords.lng },
                     mapUrl: `https://www.google.com/maps?q=${coords.lat},${coords.lng}`
                  }));
                  setIsFormFetchingGps(false);
                  showToast('ចាប់កូអរដោនេ GPS និងបញ្ចូលជោគជ័យ', 'success');
              },
              () => {
                  setIsFormFetchingGps(false);
                  showToast('សូមបើក Location ឧបករណ៍របស់អ្នក', 'error');
              },
              { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
          );
      } else {
          setIsFormFetchingGps(false);
          showToast('ឧបករណ៍របស់អ្នកមិនគាំទ្រ GPS ទេ', 'error');
      }
  };

  const approvedLocations = useMemo(() => (locations || []).filter(l => l && l.status === 'approved' && !l.isHidden), [locations]);
  const pendingLocations = useMemo(() => (locations || []).filter(l => l && l.status === 'pending'), [locations]);

  // Strict Device Block & Account Ban Appeal interface overlay screen
  if (profile?.isBanned && !isAdmin) {
      // ត្រួតពិនិត្យមើលថាតើ User នេះបានផ្ញើសំណើររួចហើយឬនៅ
      const myPendingAppeal = appeals.find(a => a.id === user?.uid || a.userId === user?.uid);

      // ប្រសិនបើបានផ្ញើហើយ លោតផ្ទាំងរង់ចាំ (Pending Review)
      if (myPendingAppeal) {
          return (
              <div className="fixed inset-0 z-[9999] bg-[#0F2B5C] text-white flex flex-col items-center justify-center p-4 text-center animate-in fade-in duration-500 font-khmer">
                  <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-5 border border-white/10 shadow-[0_0_30px_rgba(56,189,248,0.2)]">
                      <span className="text-4xl animate-pulse drop-shadow-lg">⏳</span>
                  </div>
                  <h1 className="text-lg md:text-xl font-black mb-3 text-[#38BDF8] tracking-wide">កំពុងរង់ចាំការត្រួតពិនិត្យ</h1>
                  <p className="text-[13px] md:text-[14px] font-medium leading-relaxed max-w-sm text-slate-300 bg-slate-900/40 p-4.5 rounded-2xl border border-white/10 shadow-inner">
                      សំណើរសុំបើកគណនីរបស់អ្នកបានបញ្ជូនទៅកាន់ Admin រួចរាល់ហើយ។ សូមរង់ចាំបន្តិច ដើម្បីឲ្យក្រុមការងារធ្វើការត្រួតពិនិត្យ និងសម្រេច។
                  </p>
                  
                  <div className="mt-8 flex flex-col items-center gap-2">
                     <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">ស្ថានភាព (Status)</span>
                     <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-3 py-1 rounded-lg text-[11px] font-black animate-pulse">Pending...</span>
                  </div>
              </div>
          );
      }

      // ប្រសិនបើមិនទាន់ផ្ញើ ឬត្រូវ Admin បដិសេធ (Reject) វានឹងលោតមកផ្ទាំងអោយបំពេញសារថ្មីទីនេះ
      return (
        <div className="fixed inset-0 z-[9999] bg-[#0F2B5C] text-white flex flex-col items-center justify-center p-4 text-center animate-in fade-in duration-500 font-khmer overflow-y-auto">
           <AlertOctagon className="w-10 h-10 mb-3 animate-pulse text-rose-500 shrink-0" />
           <h1 className="text-lg md:text-xl font-black mb-2 text-rose-400">គណនីត្រូវបានបិទ! (Device Blocked)</h1>
           <p className="text-[12px] md:text-[13.5px] font-medium leading-relaxed max-w-sm text-slate-200 bg-slate-900/50 p-4 rounded-2xl border border-rose-500/30 shadow-xl mb-6">
              ដោយសារតែទង្វើរនិងសកម្មភាពអវិជ្ជមានរបស់អ្នកដែលធ្វើឱ្យប៉ះពាល់ដល់ការងាររបស់អ្នកដទៃ ចឹងមិនអាចចូលប្រើបានទេ ប្រសិនបើអ្នកចង់ប្រើត្រូវធ្វើតាមនីតិវិធីដូចខាងក្រោម បើមានលើកទីពីរនោះប្រព័ន្ធនឹងដក web app ចេញពីទូរស័ព្ទដៃរបស់ user និងមិនអាចចូលប្រើបានជារៀងរហូត។
           </p>

           <div className="w-full max-w-xs bg-white/10 p-4 rounded-2xl border border-white/10 space-y-3.5 mb-4">
               <div>
                  <label className="text-[11px] uppercase font-bold text-slate-300 block mb-1 text-left">១. ថតរូបមុខបញ្ជាក់អត្តសញ្ញាណ *</label>
                  
                  {isCapturing && (
                    <div className="w-full aspect-[4/3] bg-black rounded-xl overflow-hidden relative mb-2">
                       <video ref={videoRef} className="w-full h-full object-cover scale-x-[-1]" playsInline muted />
                       <button onClick={capturePhotoSnapshot} className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-rose-600 px-3 py-1.5 rounded-lg text-[11px] font-black flex items-center gap-1 shadow-lg"><Camera className="w-3.5 h-3.5" /> ថតយក (Capture)</button>
                       <button onClick={cancelCameraStream} className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full shadow-md"><X className="w-3.5 h-3.5"/></button>
                    </div>
                  )}

                  {!isCapturing && appealPhoto && (
                     <div className="relative w-full aspect-[16/10] bg-black/20 rounded-xl overflow-hidden border border-white/10 mb-2">
                        <img src={appealPhoto} alt="Snapshot" className="w-full h-full object-cover" />
                        <button onClick={startCamera} className="absolute bottom-2 right-2 bg-black/60 p-2 rounded-lg text-[10px] font-bold backdrop-blur-sm">ថតម្តងទៀត</button>
                     </div>
                  )}

                  {!isCapturing && !appealPhoto && (
                     <button onClick={startCamera} className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-[12px] flex items-center justify-center gap-1 transition-all shadow-md active:scale-95">
                        <Camera className="w-3.5 h-3.5"/> ថតរូបមុខផ្ទាល់ (Open Camera)
                     </button>
                  )}
               </div>
               <div>
                  <label className="text-[11px] uppercase font-bold text-slate-300 block mb-1 text-left">២. លិខិតបញ្ជាក់សេចក្តីសន្យា *</label>
                  <textarea 
                     value={appealText}
                     onChange={e => setAppealText(e.target.value)}
                     placeholder="សរសេរការសន្យារបស់អ្នកនៅទីនេះ..."
                     className="w-full bg-white/5 border border-white/10 text-white placeholder-slate-400 p-2.5 rounded-xl text-[13px] h-16 resize-none font-medium focus:border-white/30 transition-all outline-none"
                  />
               </div>
           </div>

           <div className="flex gap-2 w-full max-w-xs mt-1">
              <button onClick={() => setCurrentPage('gateway')} className="flex-1 bg-white/10 hover:bg-white/20 px-3 py-2.5 rounded-lg font-bold text-[12px] transition-all active:scale-95">ត្រឡប់ក្រោយ</button>
              <button onClick={handleAppealClick} className="flex-1 bg-rose-600 hover:bg-rose-700 px-3 py-2.5 rounded-lg font-black text-[12px] shadow-lg transition-all active:scale-95 border border-rose-500">ផ្ញើសំណើ</button>
           </div>

           {showAppealConfirm && (
              <div className="fixed inset-0 z-[10000] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 pointer-events-auto">
                 <div className="bg-white text-slate-800 rounded-2xl shadow-2xl w-full max-w-xs p-5 text-center animate-in zoom-in-95 border border-slate-200">
                    <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3">
                       <AlertOctagon className="w-6 h-6" />
                    </div>
                    <h3 className="text-[14px] font-black mb-2 text-[#0F2B5C]">បញ្ជាក់ការផ្ញើសំណើរ</h3>
                    <p className="text-[12.5px] font-medium text-slate-600 mb-5 leading-relaxed">
                       សំណើរនេះនិងផ្ញើរទៅកាន់ admin page (អ្នកគ្រប់គ្រង) ដើម្បីពិនិត្យមើលកំហុសរបស់អ្នកសូមរងចាំរយះពេល 2-3នាទី។
                    </p>
                    <div className="flex gap-2">
                       <button onClick={() => setShowAppealConfirm(false)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-2.5 rounded-xl font-bold text-[12px] transition-all active:scale-95">Back (កែតម្រូវ)</button>
                       <button onClick={confirmAndSubmitAppeal} className="flex-1 bg-[#0F2B5C] text-white px-3 py-2.5 rounded-xl font-black text-[12px] transition-all active:scale-95 shadow-md">យល់ព្រមផ្ញើ</button>
                    </div>
                 </div>
              </div>
           )}
        </div>
      );
  }
  
  
  if (currentPage === 'gateway') {
    return (
      <div
        className={`relative z-[100] flex flex-col md:flex-row font-khmer ${gatewayBg ? 'bg-transparent' : 'bg-white'} text-slate-800 w-full overflow-hidden`}
        style={{ height: fullViewportHeight, minHeight: fullViewportHeight }}
      >
        {gatewayBg && (
          <img
            src={gatewayBg}
            alt=""
            aria-hidden="true"
            className="fixed top-0 left-0 right-0 w-full object-cover object-top pointer-events-none select-none z-0"
            style={{ height: fullViewportHeight, minHeight: fullViewportHeight }}
          />
        )}
        <div aria-hidden="true" className="ios-pwa-bar-fix md:hidden" />
        {cosmicTheme && <StarryGalaxyCanvas />}

        <div className="absolute top-[calc(env(safe-area-inset-top,0px)+14px)] md:top-6 right-4 z-[200] flex gap-1 bg-white/95 p-1.5 rounded-xl border border-slate-200/80 shadow-md pointer-events-auto">
            <button onClick={() => { setLanguage('kh'); applyAppLanguage('kh'); }} className={`px-3 py-1.5 text-[10px] font-black rounded-lg transition-all ${language === 'kh' ? 'bg-[#0F2B5C] text-white shadow-md' : 'text-[#0F2B5C] hover:bg-white/60'}`}>KH</button>
            <button onClick={() => { setLanguage('en'); applyAppLanguage('en'); }} className={`px-3 py-1.5 text-[10px] font-black rounded-lg transition-all ${language === 'en' ? 'bg-[#0F2B5C] text-white shadow-md' : 'text-[#0F2B5C] hover:bg-white/60'}`}>EN</button>
        </div>

        <div className="flex-1 w-full bg-transparent flex flex-col items-center justify-center pt-[calc(max(env(safe-area-inset-top,0px),24px)+16px)] md:pt-0 z-10">
            <div className="relative w-24 h-24 flex items-center justify-center mb-4 hover:scale-105 transition-transform duration-500">
                <Hexagon className="absolute inset-0 w-full h-full text-[#0F2B5C] fill-transparent stroke-[1.5px] rotate-90" />
                <Hexagon className="absolute inset-0 w-full h-full text-[#0F2B5C] fill-[#0F2B5C] stroke-none rotate-90 scale-90" />
                {appLogo ? (
                   <img src={appLogo} alt="Logo" className="relative z-10 w-12 h-12 object-cover rounded-full" />
                ) : (
                   <GraduationCap className="relative z-10 w-12 h-12 text-[#38BDF8]" />
                )}
            </div>
            <h1 className={`font-khmer-muol text-xl md:text-3xl tracking-wide text-center px-4 ${cosmicTheme || gatewayBg ? 'text-[#0F2B5C] drop-shadow-[0_2px_4px_rgba(255,255,255,0.8)]' : 'text-[#0F2B5C]'} mb-2 mt-1`}>
                {language === 'en' ? 'Sdao Santepheap High School' : 'វិទ្យាល័យស្តៅសន្តិភាព'}
            </h1>
            <p className={`text-[11px] ${cosmicTheme || gatewayBg ? 'text-[#0F2B5C] bg-white/80' : 'text-[#0F2B5C] bg-white/10'} font-bold uppercase tracking-widest px-3 py-1 rounded-full backdrop-blur-sm mt-1`}>
                {language === 'en' ? 'VMC Youth Sdao Santepheap 2026' : 'យុវជន vmc វិ.ស្តៅសន្តិភាព 2026'}
            </p>
        </div>

        <div className="w-full md:w-1/2 md:h-full md:rounded-none md:rounded-l-[40px] bg-[#0F2B5C] rounded-t-[40px] px-6 py-10 flex flex-col justify-center items-center text-center pb-[max(env(safe-area-inset-bottom),40px)] shadow-[0_-10px_30px_rgba(15,43,92,0.15)] relative overflow-hidden z-10">
            <div className="absolute top-0 right-0 w-48 h-48 bg-[#38BDF8]/5 rounded-full blur-3xl pointer-events-none"></div>
            
            <h2 className="text-white text-xl md:text-2xl font-black mb-4 font-khmer leading-tight z-10">
                {language === 'en' ? 'Welcome to the High School Info System' : 'ស្វាគមន៍មកកាន់ប្រព័ន្ធព័ត៌មានវិទ្យាល័យ'}
            </h2>
            <p className="text-sky-100/80 text-[13px] leading-relaxed max-w-sm mb-8 font-khmer px-2 z-10 font-medium">
                {language === 'en' ? "Ratanak Mondol district's commune-village database system facilitating communication and providing fast information to citizens and youth." : 'ប្រព័ន្ធទិន្នន័យភូមិ-ឃុំ នៃស្រុករតនមណ្ឌល ដែលជួយសម្រួលដល់ការទំនាក់ទំនង និងផ្ដល់ព័ត៌មានរហ័សទាន់ចិត្តដល់ប្រជាពលរដ្ឋ និងយុវជន។'}
            </p>
            
            <button 
                onClick={() => setShowRegModal(true)} 
                className="w-full max-w-[260px] bg-white text-[#0F2B5C] py-3.5 rounded-xl font-black text-[13.5px] shadow-lg active:scale-95 transition-transform mb-3 font-khmer z-10 hover:bg-slate-50 flex justify-center items-center gap-1.5"
            >
                {language === 'en' ? 'Register / Login' : 'ចុះឈ្មោះចូលប្រើ'} <ArrowRight className="w-4 h-4"/>
            </button>

            <button 
                onClick={handleGuestEntry} 
                className="w-full max-w-[260px] bg-transparent border-2 border-white/20 text-white/80 py-3.5 rounded-xl font-bold text-[13px] active:scale-95 transition-transform hover:bg-white/10 font-khmer z-10"
            >
                {language === 'en' ? 'Skip (Guest)' : 'រំលង (ចូលជាភ្ញៀវ)'}
            </button>
        </div>

        {showRegModal && (
            <div className="fixed inset-0 z-[500] bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
                <div className="bg-white w-full max-w-xs rounded-[24px] p-6 shadow-2xl flex flex-col items-center text-center border border-slate-100 relative">
                    <button onClick={()=>setShowRegModal(false)} className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 bg-slate-50 rounded-full"><X className="w-4 h-4"/></button>
                    <div className="w-16 h-16 bg-sky-50 text-[#38BDF8] rounded-full flex items-center justify-center mb-4 border border-sky-100">
                        <User className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-black text-[#0F2B5C] mb-1 font-khmer">{language === 'en' ? 'Create New Account' : 'ការបង្កើតគណនីថ្មី'}</h3>
                    <p className="text-[12px] text-slate-500 mb-4 font-khmer font-medium">{language === 'en' ? 'This account will be linked to your current device only.' : 'គណនីនេះនឹងត្រូវភ្ជាប់សម្រាប់ឧបករណ៍បច្ចុប្បន្នរបស់អ្នកតែប៉ុណ្ណោះ។'}</p>
                    
                    <form onSubmit={handleGatewayRegister} className="w-full space-y-3">
                        <input 
                            type="text" 
                            required
                            value={regName} 
                            onChange={e=>setRegName(e.target.value)} 
                            placeholder={language === 'en' ? "Enter your account name..." : "បញ្ចូលឈ្មោះគណនីឧបករណ៍នេះ..."} 
                            className="w-full bg-slate-50 border border-slate-200 px-4 py-3.5 rounded-xl text-[14px] font-bold text-center outline-none focus:border-[#38BDF8] font-khmer text-slate-800"
                        />
                        <button type="submit" className="w-full py-3 bg-[#0F2B5C] text-white rounded-xl text-[13.5px] font-black active:scale-95 transition-transform font-khmer flex items-center justify-center gap-1.5">
                            {language === 'en' ? 'Create Account' : 'បង្កើតគណនី'} <CheckCircle className="w-4.5 h-4.5"/>
                        </button>
                    </form>
                </div>
            </div>
        )}
      </div>
    );
  }

  return (
    <div 
      className="w-full font-khmer flex flex-col md:flex-row overflow-hidden relative" 
      style={{ backgroundColor: customBg, height: fullViewportHeight, minHeight: fullViewportHeight }}
    >
      
      {toast && (
        <div className="fixed top-[calc(max(env(safe-area-inset-top),16px)+135px)] left-1/2 -translate-x-1/2 z-[5000] animate-in slide-in-from-top-2 fade-in duration-300 w-[92vw] md:max-w-sm pointer-events-none">
          <div className={`px-4 py-3 rounded-xl shadow-xl font-bold text-[12px] flex items-center gap-2.5 backdrop-blur-xl border pointer-events-auto ${toast.type === 'error' ? 'bg-rose-600/95 text-white border-rose-500' : toast.type === 'info' ? 'bg-[#0F2B5C]/95 text-white border-slate-700' : 'bg-emerald-600/95 text-white border-emerald-500'}`}>
            {toast.type === 'error' ? <XCircle className="w-4 h-4 shrink-0"/> : toast.type === 'info' ? <Bell className="w-4 h-4 shrink-0"/> : <CheckCircle className="w-4 h-4 shrink-0"/>} 
            <span className="flex-1 text-left leading-relaxed drop-shadow-sm">{safeStr(toast.msg)}</span>
          </div>
        </div>
      )}

      <Sidebar currentView={currentView} setCurrentView={setCurrentView} isAdmin={isAdmin} appLogo={appLogo} />

      <main className="flex-1 flex flex-col min-w-0 min-h-0 md:h-full relative bg-transparent md:bg-black/5 shadow-inner z-20">
        {!(currentView === 'chat' && activeChatUser) && (
          <TopHeader 
              setCurrentPage={setCurrentPage} notifications={myNotifications} notificationsOpen={notificationsOpen} 
              setNotificationsOpen={setNotificationsOpen} searchQuery={searchQuery} setSearchQuery={setSearchQuery} 
              db={db} appId={appId} user={user} appLogo={appLogo} currentView={currentView} 
              onDismissNotification={dismissNotification} language={language}
          />
        )}

        <div className="flex-1 flex flex-col min-h-0 relative w-full max-w-7xl mx-auto overflow-hidden">
           {currentView === 'home' && <div className="flex-1 overflow-y-auto px-3.5 md:px-6 pb-[calc(90px+env(safe-area-inset-bottom,20px))] hide-scrollbar pt-2"><HomeView locations={approvedLocations} searchQuery={searchQuery} favorites={favorites} toggleFavorite={toggleFavorite} onOpenLocation={handleOpenLocation} setCurrentView={setCurrentView} profile={profile} showToast={showToast} chatFeatureEnabled={chatFeatureEnabled} isAdmin={isAdmin} homeBannerIcon={homeBannerIcon} isFetchingData={isFetchingData} onLogAction={logUserAction} language={language} /></div>}
           {currentView === 'info' && (
             <div className="flex-1 overflow-y-auto px-3.5 md:px-6 pb-[calc(90px+env(safe-area-inset-bottom,20px))] hide-scrollbar pt-2">
               <InfoView 
                 locations={approvedLocations} searchQuery={searchQuery} favorites={favorites} toggleFavorite={toggleFavorite} 
                 onOpenLocation={handleOpenLocation} user={user} profile={profile} isAdmin={isAdmin} showToast={showToast} 
                 db={db} appId={appId} authReady={authReady} setCurrentView={setCurrentView} dbRegions={dbRegions} gpsCoords={gpsCoords} 
                 captureGps={handleGPS} onSaveGps={(coords) => { persistUserLocation(coords, true); startLiveGpsWatch(); }} setSearchQuery={setSearchQuery} isFetchingData={isFetchingData} onLogAction={logUserAction}
                 onOpenAddModal={() => {
                   setAddForm({ 
                     title: '', 
                     image: '', 
                     coords: null, 
                     mapUrl: '', 
                     desc: '', 
                     category: 'ឃុំ', 
                     province: '', 
                     district: 'រតនមណ្ឌល', 
                     commune: '', 
                     village: '',
                     contacts: [{ name: '', phones: [''] }]
                   });
                   setIsAddModalOpen(true);
                 }}
               />
             </div>
           )}
           {currentView === 'reports' && <div className="flex-1 overflow-y-auto px-3.5 md:px-6 pb-[calc(90px+env(safe-area-inset-bottom,20px))] hide-scrollbar pt-2"><ReportsView locations={approvedLocations} usersList={usersList} appStats={appStats} db={db} appId={appId} authReady={authReady} language={language} /></div>}
           {currentView === 'chat' && (chatFeatureEnabled || isAdmin) && <div className="flex-1 flex flex-col min-h-0 overflow-hidden p-0"><ChatView chats={chats} user={user} profile={profile} showToast={showToast} db={db} appId={appId} setCurrentView={setCurrentView} isAdmin={isAdmin} chatTargets={chatTargets} myContacts={myContacts} friendRequests={friendRequests} dbRegions={dbRegions} gpsStatus={gpsStatus} captureGps={handleGPS} gpsCoords={gpsCoords} usersList={usersList} activeChatUser={activeChatUser} setActiveChatUser={setActiveChatUser} isSoundMuted={isSoundMuted} setIsSoundMuted={setIsSoundMuted} startRealCall={startRealCall} /></div>}
           {currentView === 'chat' && !chatFeatureEnabled && !isAdmin && (
             <div className="flex-1 flex flex-col items-center justify-center p-6 text-center pb-[calc(90px+env(safe-area-inset-bottom,20px))]">
                <MessageCircle className="w-12 h-12 text-slate-300 mb-4" />
                <h2 className="text-[16px] font-black text-slate-700 mb-2">មុខងារឆាតត្រូវបានបិទ</h2>
                <p className="text-[13px] text-slate-500">អភិបាលប្រព័ន្ធបានបិទមុខងារនេះជាបណ្តោះអាសន្ន។</p>
             </div>
           )}
           {currentView === 'account' && <div className="flex-1 overflow-y-auto px-3.5 md:px-6 pb-[calc(90px+env(safe-area-inset-bottom,20px))] hide-scrollbar pt-2"><AccountView user={user} profile={profile} db={db} appId={appId} showToast={showToast} setCurrentPage={setCurrentPage} isAdmin={isAdmin} setIsAdmin={setIsAdmin} setCurrentView={setCurrentView} usersList={usersList} isSoundMuted={isSoundMuted} setIsSoundMuted={setIsSoundMuted} /></div>}
           {currentView === 'admin' && isAdmin && (
              <div className="flex-1 overflow-y-auto px-3.5 md:px-6 pb-[calc(90px+env(safe-area-inset-bottom,20px))] hide-scrollbar pt-2">
                <AdminDashboard 
                  locations={locations} setLocations={setLocations} pendingLocations={pendingLocations} usersList={usersList} cyberLogs={cyberLogs} activityLogs={activityLogs} notifications={notifications} chats={chats} dbRegions={dbRegions} setDbRegions={setDbRegions} db={db} appId={appId} authReady={authReady} fbAuthUid={fbAuthUid} showToast={showToast} setCurrentView={setCurrentView} setIsAdmin={setIsAdmin} chatTargets={chatTargets} setChatTargets={setChatTargets} appeals={appeals} setAppeals={setAppeals} cosmicTheme={cosmicTheme} setCosmicTheme={setCosmicTheme} customBg={customBg} setCustomBg={setCustomBg} appLogo={appLogo} setAppLogo={setAppLogo} gatewayBg={gatewayBg} setGatewayBg={setGatewayBg} chatFeatureEnabled={chatFeatureEnabled} setChatFeatureEnabled={setChatFeatureEnabled} boostModeEnabled={boostModeEnabled} setBoostModeEnabled={setBoostModeEnabled} boostFeatureRemoved={boostFeatureRemoved} setBoostFeatureRemoved={setBoostFeatureRemoved} homeBannerIcon={homeBannerIcon} setHomeBannerIcon={setHomeBannerIcon}
                />
              </div>
           )}
        </div>
      </main>

      {/* Hide bottom menu navigation during an active chat interaction context to save screen real estate */}
      {!(currentView === 'chat' && activeChatUser) && (
        <BottomNav currentView={currentView} setCurrentView={setCurrentView} isAdmin={isAdmin} chatFeatureEnabled={chatFeatureEnabled} language={language} />
      )}

      {selectedLocation && (
        <LocationDetailModal 
          location={selectedLocation} onClose={() => setSelectedLocation(null)} favorites={favorites} toggleFavorite={toggleFavorite} gpsCoords={gpsCoords} onCallTrigger={triggerCallFlow} onChatTrigger={triggerChatFlow} onSendLocationTrigger={handleDirectSendLocation} chatFeatureEnabled={chatFeatureEnabled} isAdmin={isAdmin} onLogAction={logUserAction}
        />
      )}

      {callPickerState.isOpen && (
        <CallPickerModal
          isOpen={callPickerState.isOpen}
          title={callPickerState.title}
          contacts={callPickerState.contacts}
          onClose={() => setCallPickerState({ isOpen: false, title: '', contacts: [] })}
          onSelectCall={(name, phone) => logUserAction('action_call', 'Call ទូរស័ព្ទ', `${callPickerState.title} - ${name}`, phone)}
        />
      )}

      {/* 
         CRITICAL MOBILE RESOLUTION: Lifting the Add Location form modal out of children contexts to root level
         with full width slide-up sheets and high-visibility scrollable dimensions!
      */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[3000] flex items-end md:items-center justify-center bg-slate-900/60 backdrop-blur-sm px-0 md:px-4 pointer-events-auto">
          <div className="relative w-full max-w-lg bg-white rounded-t-[20px] md:rounded-[20px] overflow-hidden shadow-2xl flex flex-col max-h-[90dvh] border border-slate-200 animate-in slide-in-from-bottom duration-300">
            
            <form onSubmit={handleAddSubmit} className="flex flex-col max-h-[90dvh] w-full overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                <h2 className="text-[14px] font-black text-[#0F2B5C]">
                   {addForm.district === 'រតនមណ្ឌល' ? 'បន្ថែមទិន្នន័យ៖ ស្រុករតនមណ្ឌល' : 'បន្ថែមទិន្នន័យ៖ ស្រុកផ្សេងៗ'}
                </h2>
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="p-1.5 bg-white shadow-sm border border-slate-200 rounded-full text-slate-500 hover:text-rose-500">
                   <X className="w-4.5 h-4.5"/>
                </button>
              </div>
              
              <div className="p-4 overflow-y-auto flex-1 bg-white space-y-4 pb-20 font-khmer">
                <div>
                   <label className="text-[11px] font-bold text-slate-700 block mb-1 uppercase tracking-wider">ចំណងជើង / ឈ្មោះទីតាំង *</label>
                   <input type="text" required value={addForm.title} onChange={e=>setAddForm({...addForm, title: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-[15px] outline-none font-bold text-slate-800" placeholder="ឈ្មោះទីតាំង..." />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1 uppercase tracking-wider">ប្រភេទ Category *</label>
                  <select value={addForm.category} onChange={e=>setAddForm({...addForm, category: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-[15px] outline-none font-bold text-slate-800">
                    <option value="ឃុំ">ឃុំ</option>
                    <option value="ភូមិ">ភូមិ</option>
                    <option value="ប៉ូលិស">ប៉ូលិស</option>
                    <option value="មន្ទីរពេទ្យ">ពេទ្យ</option>
                    <option value="សាលារៀន">សាលារៀន</option>
                    <option value="ផ្សេងៗ">ផ្សេងៗ</option>
                  </select>
                </div>

                {/* Contacts Form List */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3 shadow-inner">
                  <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                    <span className="text-[11px] font-black text-slate-600 block uppercase">ព័ត៌មានទំនាក់ទំនង (Contacts) *</span>
                    <button 
                      type="button" 
                      onClick={() => setAddForm({...addForm, contacts: [...addForm.contacts, { name: '', phones: [''] }]})}
                      className="text-[10px] font-black text-white bg-[#0F2B5C] px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm active:scale-95 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5"/> ថែមឈ្មោះ/តួនាទីថ្មី
                    </button>
                  </div>

                  <div className="space-y-3">
                    {addForm.contacts.map((contact, pIdx) => (
                      <div key={pIdx} className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm relative space-y-3">
                        {addForm.contacts.length > 1 && (
                          <button type="button" onClick={() => {
                             const updated = [...addForm.contacts];
                             updated.splice(pIdx, 1);
                             setAddForm({...addForm, contacts: updated});
                          }} className="absolute top-2 right-2 text-rose-500 bg-rose-50 p-1.5 rounded-lg active:scale-95 border border-rose-100"><Trash2 className="w-4 h-4"/></button>
                        )}
                        <div className={addForm.contacts.length > 1 ? "pr-8" : ""}>
                          <label className="text-[10px] font-black text-slate-500 block mb-1">ឈ្មោះ ឬ តួនាទី {pIdx + 1} *</label>
                          <input 
                            type="text" 
                            required 
                            value={contact.name} 
                            onChange={e => {
                              const updated = [...addForm.contacts];
                              updated[pIdx].name = e.target.value;
                              setAddForm({...addForm, contacts: updated});
                            }}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[13.5px] font-bold" 
                            placeholder="ឧ: លោក មេឃុំ..." 
                          />
                        </div>
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                          <div className="flex justify-between items-center mb-2">
                             <label className="text-[10px] font-black text-slate-500">លេខទូរស័ព្ទរបស់គាត់</label>
                             <button 
                                type="button" 
                                onClick={() => {
                                    const updated = [...addForm.contacts];
                                    updated[pIdx].phones.push('');
                                    setAddForm({...addForm, contacts: updated});
                                }}
                                className="text-[9px] font-black text-[#10b981] bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-md flex items-center gap-1 shadow-sm active:scale-95 transition-all"
                              >
                                <Plus className="w-3 h-3"/> ថែមលេខឲ្យគាត់
                              </button>
                          </div>
                          <div className="space-y-2">
                             {contact.phones.map((phone, phIdx) => (
                               <div key={phIdx} className="flex gap-2">
                                 <input 
                                   type="tel" 
                                   required 
                                   value={phone} 
                                   onChange={e => {
                                     const updated = [...addForm.contacts];
                                     updated[pIdx].phones[phIdx] = e.target.value;
                                     setAddForm({...addForm, contacts: updated});
                                   }}
                                   className="flex-1 bg-white border border-slate-200 rounded-xl p-2 text-[13.5px] font-bold" 
                                   placeholder="ឧ: 012 345 678..." 
                                 />
                                 {contact.phones.length > 1 && (
                                   <button 
                                     type="button" 
                                     onClick={() => {
                                       const updated = [...addForm.contacts];
                                       updated[pIdx].phones.splice(phIdx, 1);
                                       setAddForm({...addForm, contacts: updated});
                                     }}
                                     className="w-10 flex items-center justify-center bg-rose-50 text-rose-500 rounded-xl border border-rose-100 active:scale-95 shrink-0"
                                   >
                                     <Trash2 className="w-4 h-4" />
                                   </button>
                                 )}
                               </div>
                             ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Location Selection Block */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 shadow-inner space-y-2">
                    <label className="text-[11px] font-bold text-slate-600 block mb-1.5 border-b border-slate-200 pb-1.5 uppercase">កំណត់ទីតាំង</label>
                    {addForm.district === 'រតនមណ្ឌល' ? (
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="text-[10px] font-bold text-slate-500 block mb-0.5">ឃុំ</label>
                                <select 
                                  required 
                                  value={addForm.commune} 
                                  onChange={e=>setAddForm({...addForm, commune: e.target.value, village: ''})} 
                                  className="w-full bg-white rounded-xl p-2 text-[14.5px] outline-none font-bold border border-slate-200"
                                >
                                    <option value="">ជ្រើសរើស</option>
                                    {dbRegions && dbRegions["រតនមណ្ឌល"] ? Object.keys(dbRegions["រតនមណ្ឌល"]).map(c=><option key={c} value={c}>{c}</option>) : null}
                                </select>
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-slate-500 block mb-0.5">ភូមិ</label>
                                <select 
                                  required 
                                  disabled={!addForm.commune} 
                                  value={addForm.village} 
                                  onChange={e=>setAddForm({...addForm, village: e.target.value})} 
                                  className="w-full bg-white rounded-xl p-2 text-[14.5px] outline-none font-bold border border-slate-200 disabled:opacity-50"
                                >
                                    <option value="">ជ្រើសរើស</option>
                                    {addForm.commune && dbRegions && dbRegions["រតនមណ្ឌល"] && dbRegions["រតនមណ្ឌល"][addForm.commune] 
                                      ? dbRegions["រតនមណ្ឌល"][addForm.commune].map(v=><option key={v} value={v}>{v}</option>) 
                                      : null
                                    }
                                </select>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-2">
                            <input type="text" required value={addForm.province} onChange={e=>setAddForm({...addForm, province: e.target.value})} className="w-full bg-white border border-slate-200 rounded-xl p-2 text-[13px] outline-none font-bold" placeholder="ខេត្ត..."/>
                            <input type="text" required value={addForm.district} onChange={e=>setAddForm({...addForm, district: e.target.value})} className="w-full bg-white border border-slate-200 rounded-xl p-2 text-[13px] outline-none font-bold" placeholder="ស្រុក..."/>
                        </div>
                    )}
                </div>

                <div>
                    <label className="text-[11px] font-bold text-slate-500 block mb-1 uppercase">ទីតាំង (GPS)</label>
                    <button type="button" onClick={setGPSForForm} className={`w-full ${addForm.coords ? 'bg-[#0F2B5C]/10 text-[#0F2B5C] border-[#0F2B5C]/20' : 'bg-slate-100 text-slate-600 border-slate-300'} border-2 py-3 rounded-xl font-bold text-[12px] flex items-center justify-center gap-1.5 truncate px-2`}>
                       {isFormFetchingGps ? <Loader2 className="w-4 h-4 animate-spin"/> : <MapPin className="w-4 h-4 shrink-0"/>}
                       {isFormFetchingGps ? 'កំពុងចាប់ទីតាំង...' : addForm.coords ? '✓ ចាប់បានទីតាំងជោគជ័យ' : 'ចុចដើម្បីទាញយក GPS'}
                    </button>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1 uppercase">រូបភាព (Upload Picture) *</label>
                  <label className="relative flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100 overflow-hidden">
                     {addForm.image ? (
                        <React.Fragment>
                           <img src={addForm.image} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                           <div className="absolute inset-0 bg-black/40 flex items-center justify-center pointer-events-none">
                              <span className="text-slate-800 font-bold bg-white/95 px-2.5 py-1.5 rounded-xl text-[11px] flex gap-1 items-center pointer-events-auto">
                                 <Edit3 className="w-3.5 h-3.5"/> ប្តូររូបភាព
                              </span>
                           </div>
                        </React.Fragment>
                     ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400 z-10">
                           <ImageSvgIcon className="mb-1" />
                           <span className="text-[11px] font-bold text-slate-500">ចុចដើម្បី Upload រូបភាព</span>
                        </div>
                     )}
                     <input 
                       type="file" 
                       accept="image/*" 
                       className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                       onChange={e => {
                          if (e.target.files && e.target.files[0]) {
                             const file = e.target.files[0];
                             const reader = new FileReader();
                             reader.onload = (event) => {
                                const img = new Image();
                                img.onload = () => {
                                   const canvas = document.createElement('canvas');
                                   let width = img.width;
                                   let height = img.height;
                                   const max = 800; // Compress image to prevent Firestore 1MB limit error
                                   if (width > height && width > max) { height *= max / width; width = max; }
                                   else if (height > max) { width *= max / height; height = max; }
                                   canvas.width = width;
                                   canvas.height = height;
                                   const ctx = canvas.getContext('2d');
                                   ctx.drawImage(img, 0, 0, width, height);
                                   setAddForm(prev => ({ ...prev, image: canvas.toDataURL('image/jpeg', 0.7) }));
                                };
                                img.src = event.target.result;
                             };
                             reader.readAsDataURL(file);
                          }
                       }} 
                     />
                  </label>
                </div>
                
                <div>
                   <label className="text-[11px] font-bold text-slate-500 block mb-1 uppercase">ការពណ៌នា</label>
                   <textarea value={addForm.desc} onChange={e=>setAddForm({...addForm, desc: e.target.value})} placeholder="សរសេរការពណ៌នាខ្លីៗ..." className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-[14.5px] outline-none h-20 resize-none font-medium text-slate-800"></textarea>
                </div>
              </div>

              {/* STICKY FOOTER SUBMIT BUTTON */}
              <div className="p-3 border-t border-slate-100 shrink-0 pb-safe bg-slate-50 sticky .bottom-nav0 z-10 shadow-[0_-4px_10px_rgba(0,0,0,0.02)]">
                 <button type="submit" disabled={isFormSubmitting} className="w-full py-3.5 rounded-xl font-black btn-gradient disabled:opacity-50 text-[13.5px] flex justify-center items-center gap-1.5 shadow-md">
                     {isFormSubmitting ? <><Loader2 className="w-4 h-4 animate-spin"/> កំពុងផ្ញើរ...</> : isAdmin ? '✓ បញ្ចូលទិន្នន័យ (Auto Approve)' : '📤 ផ្ញើរសំណើរទៅកាន់ Admin'}
                 </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {}
      {/* INCOMING CALL OVERLAY */}
      {incomingCall && (
         <div className="fixed inset-0 z-[6000] bg-slate-900/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-white animate-in zoom-in-95 duration-300 font-khmer">
             <div className="text-center space-y-4 mb-10">
                 <div className="relative w-32 h-32 mx-auto">
                    <div className="absolute inset-0 bg-emerald-500 rounded-full animate-ping opacity-30"></div>
                    <img src={incomingCall.callerAvatar} className="w-full h-full object-cover rounded-full border-4 border-slate-700 shadow-2xl relative z-10" alt="caller" />
                 </div>
                 <h2 className="text-2xl font-black">{safeStr(incomingCall.callerName)}</h2>
                 <p className="text-emerald-400 font-bold">{incomingCall.isVideo ? 'វីដេអូខល (Video Call)' : 'ហៅសំឡេង (Voice Call)'} ចូល...</p>
             </div>
             <div className="flex gap-10">
                 <button onClick={() => rejectIncomingCall()} className="w-16 h-16 rounded-full bg-rose-500 hover:bg-rose-600 flex items-center justify-center shadow-lg active:scale-90 transition-all">
                     <Phone className="w-6 h-6 rotate-[135deg] fill-current" />
                 </button>
                 <button onClick={acceptIncomingCall} className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-600 flex items-center justify-center shadow-lg active:scale-90 transition-all animate-bounce">
                     <Phone className="w-6 h-6 fill-current" />
                 </button>
             </div>
         </div>
      )}

      {/* ACTIVE CALL OVERLAY */}
      {callState.isActive && (
         <div className="fixed inset-0 z-[5000] bg-[#0f172a] text-white flex flex-col font-khmer touch-none animate-in fade-in duration-300">
             <div className="absolute inset-0 bg-black flex items-center justify-center overflow-hidden">
                 <video 
                     ref={remoteVideoRef} 
                     autoPlay 
                     playsInline 
                     className={`w-full h-full object-cover ${!callState.isVideo ? 'opacity-0' : 'opacity-100'}`} 
                 />
                 {!callState.isVideo && (
                     <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900">
                         <div className={`relative w-40 h-40 ${callState.status === 'calling' ? 'animate-pulse' : ''}`}>
                             <div className="absolute inset-0 rounded-full bg-[#38BDF8] blur-3xl opacity-20"></div>
                             <img src={callState.peerInfo?.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'} className="w-full h-full rounded-full object-cover border-4 border-slate-700 relative z-10 shadow-2xl" alt="avatar" />
                         </div>
                     </div>
                 )}
             </div>

             {callState.isVideo && callState.isCameraOn && (
                 <div className="absolute top-20 right-4 w-28 h-40 bg-slate-800 rounded-xl overflow-hidden border-2 border-slate-600 shadow-2xl z-20">
                     <video 
                         ref={localVideoRef} 
                         autoPlay 
                         playsInline 
                         muted
                         className="w-full h-full object-cover transform scale-x-[-1]" 
                     />
                 </div>
             )}

             <div className="absolute top-0 left-0 right-0 p-6 bg-gradient-to-b from-black/80 to-transparent z-20 pt-safe">
                 <h2 className="text-xl font-black drop-shadow-md text-center">{safeStr(callState.peerInfo?.label || callState.peerInfo?.username)}</h2>
                 <p className="text-center text-slate-300 font-bold text-[13px] mt-1 drop-shadow-md">
                    {callState.status === 'calling' ? 'កំពុងហៅ (Calling)...' :
                     callState.status === 'connected' ? 
                     <span className="text-emerald-400">{Math.floor(callState.duration / 60)}:{(callState.duration % 60).toString().padStart(2, '0')}</span> 
                     : '...'}
                 </p>
             </div>

             <div className="absolute bottom-10 left-0 right-0 flex justify-center items-center gap-6 z-20 pb-safe">
                 <button onClick={toggleMic} className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-all ${callState.isMicOn ? 'bg-slate-700/80 hover:bg-slate-600' : 'bg-rose-500 text-white'}`}>
                     {callState.isMicOn ? <Mic className="w-5 h-5"/> : <VolumeX className="w-5 h-5"/>}
                 </button>
                 
                 {callState.isVideo && (
                     <button onClick={toggleCamera} className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-all ${callState.isCameraOn ? 'bg-slate-700/80 hover:bg-slate-600' : 'bg-rose-500 text-white'}`}>
                         <Camera className="w-5 h-5"/>
                     </button>
                 )}

                 <button onClick={toggleSpeaker} className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-all ${callState.isSpeakerOn ? 'bg-slate-700/80 hover:bg-slate-600' : 'bg-rose-500 text-white'}`}>
                     {callState.isSpeakerOn ? <Volume2 className="w-5 h-5"/> : <VolumeX className="w-5 h-5"/>}
                 </button>

                 <button onClick={endRealCall} className="w-[64px] h-[64px] rounded-full bg-rose-500 flex items-center justify-center text-white shadow-[0_0_20px_rgba(244,63,94,0.4)] hover:bg-rose-600 transition-all active:scale-90 border-2 border-rose-400">
                    <Phone className="w-6 h-6 rotate-[135deg] fill-current" />
                 </button>
             </div>
         </div>
      )}

    </div>
  );
}

const Sidebar = ({ currentView, setCurrentView, isAdmin, appLogo, chatFeatureEnabled }) => {
  const navItems = [
    { id: 'home', icon: Home, label: 'ទំព័រដើម' },
    { id: 'info', icon: Info, label: 'ព័ត៌មាន' },
    { id: 'reports', icon: TrendingUp, label: 'របាយការណ៍' },
  ];
  navItems.push({ id: 'account', icon: User, label: 'គណនី' });
  if (isAdmin) navItems.push({ id: 'admin', icon: ShieldCheck, label: 'អ្នកគ្រប់គ្រង' });

  return (
    <aside className="hidden md:flex flex-col w-[240px] bg-white border-r border-slate-200 z-10 h-[100dvh] shrink-0 shadow-sm animate-in fade-in">
      <div className="p-4 flex items-center gap-3 border-b border-slate-100">
        <div className="w-9 h-9 bg-slate-50 rounded-lg flex items-center justify-center overflow-hidden shrink-0 border border-slate-200">
           {appLogo ? (
              <img src={appLogo} alt="Logo" className="w-full h-full object-cover" />
           ) : (
              <GraduationCap className="w-6 h-6 text-[#0F2B5C]" />
           )}
        </div>
        <div className="min-w-0">
          <h1 className="font-khmer-muol text-[13px] text-[#0F2B5C] leading-none tracking-wide truncate pt-1">វិស្តៅសន្តិភាព</h1>
          <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Admin Portal</p>
        </div>
      </div>
      
      <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto hide-scrollbar">
        <div className="text-[10px] font-bold text-slate-400 mb-2 px-3 uppercase tracking-wider">ម៉ឺនុយទំព័រ</div>
        {navItems.map(item => (
          <button key={item.id} onClick={() => setCurrentView(item.id)} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all duration-200 ${currentView === item.id ? 'bg-[#0F2B5C] text-white font-bold shadow-md' : 'text-slate-500 hover:bg-slate-50 font-medium hover:text-[#0F2B5C]'}`}>
            <item.icon className="w-5 h-5" />
            <div className="text-[13.5px]">{item.label}</div>
          </button>
        ))}
      </div>
    </aside>
  );
};

// 💡 Component Navigation Bar ខាងក្រោមដែលបានសម្រួលឱ្យទាបល្មម និងចុចរលូន (Smooth Touch)


const BottomNav = ({
  currentView,
  setCurrentView,
  isAdmin,
  chatFeatureEnabled,
  language,
}) => {
  const lang = language || localStorage.getItem('tp_app_lang') || 'kh';
  const L = (kh, en) => (lang === 'en' ? en : kh);

  const navItems = [
    { id: 'home', icon: Home, label: L('ទំព័រដើម', 'Home') },
    { id: 'info', icon: Info, label: L('ព័ត៌មាន', 'Info') },
    { id: 'reports', icon: TrendingUp, label: L('របាយការណ៍', 'Reports') },
    { id: 'account', icon: User, label: L('គណនី', 'Account') },
  ];

  if (isAdmin) {
    navItems.push({
      id: 'admin',
      icon: ShieldCheck,
      label: 'Admin',
    });
  }

  return (
  <div
    className="md:hidden shrink-0 w-full"
      style={{
        position: 'relative',
        zIndex: 50,
        height: '83px',
        margin: 0,
        paddingBottom: '24px',
        boxSizing: 'border-box',
        backgroundColor: '#12285a',
        borderTop: '1px solid rgba(255,255,255,0.15)',
      }}
    >
      <div
        className="flex justify-around items-center w-full"
        style={{ height: '59px', margin: 0, padding: 0 }}
      >
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentView(item.id)}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className="bottom-nav-btn flex-1 h-full flex flex-col items-center justify-center gap-1 active:scale-95 select-none transition-transform"
                style={{
                  minWidth: 0,
                  color: isActive ? '#38BDF8' : '#FFFFFF',
                  background: 'transparent',
                  backgroundColor: 'transparent',
                  backgroundImage: 'none',
                  border: 'none',
                  boxShadow: 'none',
                  outline: 'none',
                  WebkitAppearance: 'none',
                  appearance: 'none',
                  opacity: 1,
                  padding: '6px 4px 2px',
                  cursor: 'pointer',
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
              <Icon
                className="w-6 h-6 shrink-0"
                style={{
                  color: isActive ? '#38BDF8' : '#FFFFFF',
                  stroke: isActive ? '#38BDF8' : '#FFFFFF',
                  opacity: 1,
                }}
                aria-hidden="true"
              />

              <span
                className="text-[10.5px] font-bold leading-tight whitespace-nowrap"
                style={{
                  color: isActive ? '#38BDF8' : '#FFFFFF',
                  opacity: 1,
                }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const TopHeader = ({ setCurrentPage, notifications, notificationsOpen, setNotificationsOpen, searchQuery, setSearchQuery, db, appId, user, appLogo, currentView, onDismissNotification, language }) => {
    const lang = language || localStorage.getItem('tp_app_lang') || 'kh';
    const L = (kh, en) => (lang === 'en' ? en : kh);

    const [isOnline, setIsOnline] = useState(navigator.onLine);
    useEffect(() => {
      const updateStatus = () => setIsOnline(navigator.onLine);
      window.addEventListener('online', updateStatus);
      window.addEventListener('offline', updateStatus);
      return () => {
        window.removeEventListener('online', updateStatus);
        window.removeEventListener('offline', updateStatus);
      };
    }, []);

    return (
        <div className="top-app-header bg-white border-b border-slate-200 pt-[calc(env(safe-area-inset-top,0px)+12px)] md:pt-4 px-4 pb-3.5 shadow-sm relative z-40 shrink-0 w-full">
           <div aria-hidden="true" className="ios-pwa-bar-fix md:hidden" />
           <div className="flex justify-between items-center gap-2 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                 <div className="w-11 h-11 md:w-12 md:h-12 shrink-0 bg-white rounded-full flex items-center justify-center overflow-hidden p-0.5 border border-slate-200 shadow-sm">
                    {appLogo ? (
                       <img src={appLogo} className="w-full h-full object-cover rounded-full" alt="Logo" />
                    ) : (
                       <GraduationCap className="w-6 h-6 text-[#0F2B5C]" />
                    )}
                 </div>
                 <div className="min-w-0">
                    <h1 className="font-khmer-muol text-[17px] sm:text-[18px] md:text-[19px] leading-snug text-[#0F2B5C] tracking-wide truncate">វិទ្យាល័យស្តៅសន្តិភាព</h1>
                    {!isOnline && <span className="text-[9px] text-amber-600 font-bold bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded mt-0.5 inline-block"> Offline Mode ⚠️</span>}
                 </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                 <button 
                   onClick={() => {
                      localStorage.removeItem('tp_is_guest');
                      setCurrentPage('gateway');
                   }} 
                   className="flex items-center justify-center p-2 text-[#0F2B5C] bg-slate-50 border border-slate-200 rounded-xl active:scale-95 transition-transform shadow-sm"
                 >
                    <ArrowLeft className="w-4.5 h-4.5 text-[#0F2B5C]" />
                 </button>

                 <div className="relative">
                     <button className="p-2 bg-slate-50 rounded-full active:scale-95 transition-transform shadow-sm border border-slate-200 relative" onClick={() => {
                        const nextOpen = !notificationsOpen;
                        setNotificationsOpen(nextOpen);
                        if (nextOpen) {
                          try {
                            if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                              const permPromise = Notification.requestPermission(); if (permPromise && typeof permPromise.catch === "function") permPromise.catch(() => {});
                            }
                          } catch {}
                        }
                     }}>
                        <Bell className="w-5 h-5 text-[#0F2B5C]" />
                        {/* ✅ [ចំណុច 4] Badge ស្ថិតនៅជ្រុងខាងលើ-ខាងស្តាំ តម្រឹមជាមួយឆ្អឹងជំនីរ ដោយស្ថិតក្នុងប៊ូតុង (relative) */}
                        {notifications && notifications.length > 0 && (
                          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 rounded-full animate-bounce flex items-center justify-center text-[9px] font-black text-white border-2 border-white">
                            {notifications.length > 99 ? '99+' : notifications.length}
                          </span>
                        )}
                     </button>
                     {notificationsOpen && typeof document !== 'undefined' && createPortal(
                        <div className="fixed inset-0 z-[4000] flex items-center justify-center bg-slate-900/55 p-4 animate-in fade-in duration-150 pointer-events-auto font-khmer">
                          <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-md max-h-[80vh] flex flex-col border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200 text-slate-800">
                            <div className="p-4 border-b border-slate-100 font-bold flex justify-between items-center bg-slate-50 shrink-0">
                              <div className="flex items-center gap-2.5">
                                 <div className="w-9 h-9 rounded-full bg-sky-50 text-[#0F2B5C] flex items-center justify-center border border-sky-100">
                                    <Bell className="w-5 h-5 text-[#0F2B5C]" />
                                 </div>
                                 <div>
                                    <h3 className="font-black text-[14px] text-[#0F2B5C]">{L('ការជូនដំណឹង', 'Notifications')}</h3>
                                    <p className="text-[10px] text-slate-400 font-bold mt-0.5">{notifications?.length || 0} សារក្នុងប្រព័ន្ធ</p>
                                 </div>
                              </div>
                              <button onClick={() => setNotificationsOpen(false)} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition active:scale-95"><X className="w-4 h-4 text-slate-600" /></button>
                            </div>
                            <div className="overflow-y-auto p-3 space-y-2.5 flex-1 hide-scrollbar">
                              {!notifications || notifications.length === 0 ? (
                                <div className="py-12 flex flex-col items-center justify-center text-center">
                                   <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-2 text-slate-400">
                                      <Bell className="w-6 h-6" />
                                   </div>
                                   <p className="text-[12px] text-slate-400 font-bold">{L('គ្មានសារថ្មីទេ', 'No new messages')}</p>
                                </div>
                              ) : 
                                notifications.map(n => (
                                  <div key={n.id} className="p-3 bg-slate-50/70 hover:bg-slate-100/70 rounded-xl border border-slate-200/70 flex justify-between items-start gap-3 transition">
                                    <div className="flex-1">
                                      <p className={`text-[12.5px] font-black flex items-center gap-1.5 ${n.type === 'error' ? 'text-rose-600' : 'text-[#0F2B5C]'}`}>
                                          <Bell className="w-3.5 h-3.5 shrink-0"/> {safeStr(n.title)}
                                      </p>
                                      <p className="text-[11.5px] text-slate-600 mt-1 font-medium leading-relaxed">{safeStr(n.msg)}</p>
                                      {n.timestamp && (
                                         <span className="text-[9px] text-slate-400 font-bold mt-1.5 block">
                                            {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(n.timestamp).toLocaleDateString()}
                                         </span>
                                      )}
                                    </div>
                                    <button onClick={async () => { if (onDismissNotification) { await onDismissNotification(n); } else if (db) { await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_notifications', n.id)).catch(()=>{}); } }} className="text-slate-400 hover:text-rose-500 shrink-0 p-1 rounded-full"><X className="w-3.5 h-3.5"/></button>
                                  </div>
                                ))
                              }
                            </div>
                            <div className="p-3 border-t border-slate-100 bg-slate-50 flex justify-end">
                               <button onClick={() => setNotificationsOpen(false)} className="px-4 py-2 bg-[#0F2B5C] text-white rounded-xl text-[12px] font-black shadow-sm active:scale-95 transition">
                                  {L('បិទ', 'Close')}
                                </button>
                            </div>
                          </div>
                        </div>,
                        document.body
                      )}
                 </div>
              </div>
           </div>
           
        <div className="flex flex-col w-full">
              {(currentView === 'home' || currentView === 'info') && (
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    document.activeElement?.blur(); 
                  }} 
                  className="relative w-full"
                >
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                    <Search className="w-4.5 h-4.5" />
                  </div>
                  <input 
                    type="search" 
                    placeholder={L('ស្វែងរកទីតាំង ឬសេវាកម្ម...', 'Search locations or services...')} 
                    className="w-full bg-slate-50 text-slate-800 placeholder-slate-400 rounded-xl py-2.5 pl-10 pr-4 outline-none text-[14px] font-bold border border-slate-200 focus:border-[#38BDF8] focus:bg-white transition-all shadow-inner" 
                    value={searchQuery} 
                    onChange={(e) => setSearchQuery(e.target.value)} 
                  />
                </form>
              )}
            </div>
          </div>
        );
      };
const HomeView = ({ locations = [], searchQuery, favorites = {}, toggleFavorite, onOpenLocation, setCurrentView, profile, showToast, chatFeatureEnabled, isAdmin, homeBannerIcon, isFetchingData, onLogAction, language }) => {
  const lang = language || localStorage.getItem('tp_app_lang') || 'kh';
  const L = (kh, en) => (lang === 'en' ? en : kh);
  const [activeHomeFilter, setActiveHomeFilter] = useState('All');
  
  const filtered = useMemo(() => {
     return (locations || []).filter(l => {
         if (!l) return false;
         
         // ✅ [ចំណុច 9 & 12] Smart Search ដើម — រក្សាទុកដូចដើម ១០០%
         const rawSearch = safeStr(searchQuery).toLowerCase().trim();
         const cleanSearch = rawSearch.replace(/^(ឃុំ|ភូមិ|ស្រុក|សង្កាត់|ខេត្ត)\s*/, '');
         const searchTerms = cleanSearch.split(/\s+/).filter(Boolean);
         
         const matchesSearch = searchTerms.length === 0 || searchTerms.every(term => 
            safeStr(l.title).toLowerCase().includes(term) || 
            safeStr(l.desc).toLowerCase().includes(term) ||
            safeStr(l.commune).toLowerCase().includes(term) ||
            safeStr(l.village).toLowerCase().includes(term) ||
            safeStr(l.category).toLowerCase().includes(term) ||
            safeStr(l.district).toLowerCase().includes(term)
         );
            
         if(activeHomeFilter === 'All') return matchesSearch;
         if(activeHomeFilter === 'រតនមណ្ឌល') return matchesSearch && l.district === 'រតនមណ្ឌល';
         if(activeHomeFilter === 'ផ្សេងៗ') return matchesSearch && l.district !== 'រតនមណ្ឌល';
         return matchesSearch;
     });
  }, [locations, searchQuery, activeHomeFilter]);

  const sortedFiltered = useMemo(() => {
     return [...filtered].sort((a, b) => {
         const aFav = favorites[a.id] ? 1 : 0;
         const bFav = favorites[b.id] ? 1 : 0;
         if (aFav !== bFav) return bFav - aFav;
         
         const getPri = (cat) => {
             const c = String(cat || '').trim();
             if (['ប៉ូលិស', 'មន្ទីរពេទ្យ', 'ពេទ្យ', 'សាលារៀន'].includes(c)) return 3;
             if (['ឃុំ', 'សង្កាត់'].includes(c)) return 2;
             return 1;
         };
         const aPri = getPri(a.category);
         const bPri = getPri(b.category);
         if (aPri !== bPri) return bPri - aPri;

         return (b.timestamp || 0) - (a.timestamp || 0);
      });
  }, [filtered, favorites]);

  const handleOtherDistricts = () => {
     showToast(L('មុខងារកំពុងអភិវឌ្ឍ (Under Development) ⚠️', 'Feature under development ⚠️'), 'info');
  };

  return (
    // ✅ [ចំណុច 10] UI ស្អាតសម្រាប់ទូរស័ព្ទ — គម្លាតតូចជាង (space-y-3), ខ្នាតអក្សរតម្រឹមឡើងវិញ
    <div className="space-y-3 pt-2 w-full flex-1 font-khmer">
      {/* Banner: បន្ថយកម្ពស់ 110px → 92px ឲ្យកាន់តែស្អាតលើ screen តូច */}
      <div className="bg-[#0F2B5C] rounded-[16px] p-3.5 relative overflow-hidden flex flex-row items-center justify-between w-full min-h-[92px] shadow-md">
         <div className="absolute top-0 right-0 w-32 h-full bg-[#38BDF8]/10 rounded-l-[80px] z-0 pointer-events-none"></div>
         
         <div className="flex-1 z-10 pr-3">
             <h1 className="text-[13px] md:text-lg font-black text-white leading-snug mb-0.5 font-khmer">
                 {L('ទិន្នន័យសំខាន់ៗ នៅទីនេះ!', 'Key Data Right Here!')}
             </h1>
             <p className="text-[11px] text-sky-200 mb-2.5 font-bold">
                 {L('រហ័ស ងាយស្រួល និងជឿជាក់បាន ១០០%', 'Fast, easy and 100% reliable')}
             </p>
             <button onClick={()=>setCurrentView('info')} className="bg-[#38BDF8] text-[#0F2B5C] px-3 py-1.5 rounded-lg text-[11px] font-black flex items-center gap-1 hover:bg-sky-400">
                 {L('ស្វែងយល់', 'Explore')} <ArrowRight className="w-3.5 h-3.5"/>
             </button>
         </div>
         <div className="w-[60px] h-[60px] shrink-0 z-10 overflow-hidden rounded-full bg-white border-2 border-[#38BDF8] flex items-center justify-center p-0.5">
             {homeBannerIcon ? (
                <img src={homeBannerIcon} alt="Banner Icon" className="w-full h-full object-cover rounded-full" />
             ) : (
                <GraduationCap className="w-9 h-9 text-[#0F2B5C]" />
             )}
         </div>
      </div>

      <div>
         <div className="flex justify-between items-center mb-2 px-1 border-l-4 border-[#0F2B5C] pl-2">
            <h2 className="font-black text-[12.5px] text-slate-800 leading-none">{L('ជម្រើសទីតាំង', 'Location Options')}</h2>
         </div>
         <div className="grid grid-cols-2 gap-2.5">
            <button onClick={() => { const next = activeHomeFilter==='រតនមណ្ឌល'?'All':'រតនមណ្ឌល'; setActiveHomeFilter(next); if (next === 'រតនមណ្ឌល' && onLogAction) onLogAction('action_filter', 'ចុចមើលស្រុក', 'រតនមណ្ឌល'); }} className={`p-2 flex flex-col justify-center items-center transition-all rounded-[14px] shadow-sm border ${activeHomeFilter==='រតនមណ្ឌល' ? 'border-[#0F2B5C] bg-[#0F2B5C] text-white' : 'border-slate-200 bg-white text-[#0F2B5C]'}`}>
               <div className={`p-1.5 rounded-lg mb-1 ${activeHomeFilter==='រតនមណ្ឌល' ? 'bg-white/20 text-white' : 'bg-slate-50 text-[#0F2B5C]'}`}><MapSvgIcon /></div>
               <span className="font-black text-[11.5px]">{L('រតនមណ្ឌល', 'Ratanak Mondul')}</span>
            </button>
            <button onClick={handleOtherDistricts} className={`p-2 flex flex-col justify-center items-center transition-all rounded-[14px] shadow-sm border border-slate-200 bg-white text-[#38BDF8]`}>
               <div className="p-1.5 rounded-lg mb-1 bg-slate-50"><Globe className="w-5 h-5" /></div>
               <span className="font-black text-[11.5px]">{L('ស្រុកផ្សេងៗ', 'Other Districts')}</span>
            </button>
         </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2 px-1 border-l-4 border-[#38BDF8] pl-2">
          <h2 className="text-[12.5px] font-black text-slate-800 leading-none">
            {L('ទិន្នន័យដែលបានបញ្ចូល', 'Added Data')}
            {/* ✅ [ចំណុច 9 & 12] បង្ហាញចំនួនលទ្ធផលពេលស្វែងរកតាមភូមិ */}
            {searchQuery.trim() && <span className="ml-2 text-[10px] font-black text-[#38BDF8] bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded-full">({sortedFiltered.length})</span>}
          </h2>
          <button onClick={() => setCurrentView('info')} className="text-[11px] font-bold text-slate-600 flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
            {L('មើលទាំងអស់', 'View All')} <ArrowRight className="w-3.5 h-3.5"/>
          </button>
        </div>
        {sortedFiltered.length === 0 ? (
           isFetchingData ? (
               <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4 w-full">
                   {[1,2,3,4].map(i => (
                       <div key={i} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[200px] animate-pulse">
                           <div className="w-full aspect-[16/10] bg-slate-200 shrink-0"></div>
                           <div className="p-2.5 flex flex-col gap-2 flex-1">
                               <div className="h-3 bg-slate-200 rounded-md w-1/3"></div>
                               <div className="h-4 bg-slate-200 rounded-md w-3/4 mt-1"></div>
                               <div className="h-2.5 bg-slate-200 rounded-md w-1/2 mt-2"></div>
                               <div className="h-2.5 bg-slate-200 rounded-md w-full mt-1"></div>
                           </div>
                       </div>
                   ))}
               </div>
           ) : (
               <div className="text-center py-8 bg-white rounded-xl border border-dashed border-slate-200 font-bold text-[12px] text-slate-400 shadow-sm flex flex-col items-center">
                 <MapPin className="w-8 h-8 mb-2 text-slate-300"/>
                 {searchQuery.trim() 
                    ? L(`គ្មានទិន្នន័យត្រូវនឹង "${searchQuery.trim()}"`, `No data matching "${searchQuery.trim()}"`) 
                    : L('គ្មានទិន្នន័យ', 'No data')}
               </div>
           )
        ) : (
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4">
            {sortedFiltered.map(loc => loc && (
              <LocationCard key={loc.id} location={loc} isFavorite={!!favorites[loc.id]} onToggleFavorite={() => toggleFavorite(loc.id)} onClick={() => onOpenLocation(loc)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
const InfoView = ({ locations = [], searchQuery, favorites = {}, toggleFavorite, onOpenLocation, user, profile, isAdmin, showToast, db, appId, authReady = true, setCurrentView, dbRegions, gpsCoords, captureGps, onSaveGps, onOpenAddModal, setSearchQuery, isFetchingData, onLogAction }) => {
  const [activeTab, setActiveTab] = useState('រតនមណ្ឌល');
  const [activeFilter, setActiveFilter] = useState('ទាំងអស់');

  const [isHowToModalOpen, setIsHowToModalOpen] = useState(false);
  const [howToData, setHowToData] = useState(() => loadFastCacheSync('how_to_use', null));
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
     if(db && appId && authReady) {
         const unsub = onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'how_to_use'), (docSnap) => {
             if(docSnap.exists()) {
                 const data = docSnap.data();
                 setHowToData(data);
                 saveFastCache('how_to_use', data, null, null, 500);
             } else {
                 setHowToData(null);
             }
         }, (err) => {});
         return () => unsub();
     }
  }, [db, appId, authReady]);

  const filtered = useMemo(() => {
    return (locations || []).filter(l => {
        if (!l) return false;
        
        // ធ្វើឲ្យការស្វែងរកកាន់តែឆ្លាតវៃ (Smart Search): កាត់ពាក្យ "ឃុំ", "ភូមិ" ចេញ និងបំបែកពាក្យស្វែងរក
        const rawSearch = safeStr(searchQuery).toLowerCase().trim();
        const cleanSearch = rawSearch.replace(/^(ឃុំ|ភូមិ|ស្រុក|សង្កាត់|ខេត្ត)\s*/, '');
        const searchTerms = cleanSearch.split(/\s+/).filter(Boolean);
        
        const matchesSearch = searchTerms.length === 0 || searchTerms.every(term => 
            safeStr(l.title).toLowerCase().includes(term) || 
            safeStr(l.desc).toLowerCase().includes(term) ||
            safeStr(l.commune).toLowerCase().includes(term) ||
            safeStr(l.village).toLowerCase().includes(term) ||
            safeStr(l.category).toLowerCase().includes(term) ||
            safeStr(l.district).toLowerCase().includes(term)
        );
        
        if (searchTerms.length > 0) return matchesSearch; // វាយស្វែងរក = បង្ហាញទាំងអស់ដែលត្រូវ មិនកំណត់ Tab/Filter
const isRatanak = l.district === 'រតនមណ្ឌល';
if (activeTab === 'រតនមណ្ឌល' && !isRatanak) return false;
if (activeTab === 'ស្រុកផ្សេងៗ' && isRatanak) return false;
let matchesLevel = true;
if (activeFilter === 'ឃុំ' && l.category !== 'ឃុំ') matchesLevel = false;
if (activeFilter === 'ភូមិ' && l.category !== 'ភូមិ') matchesLevel = false;
if (activeFilter === 'ប៉ូលីស' && l.category !== 'ប៉ូលិស') matchesLevel = false;
if (activeFilter === 'ពេទ្យ' && l.category !== 'មន្ទីរពេទ្យ' && l.category !== 'ពេទ្យ') matchesLevel = false;
if (activeFilter === 'សាលារៀន' && l.category !== 'សាលារៀន') matchesLevel = false;
return matchesLevel;
    });
  }, [locations, searchQuery, activeTab, activeFilter]);

  const sortedFiltered = useMemo(() => {
     return [...filtered].sort((a, b) => {
         // 1. Favorites មកមុនគេ
         const aFav = favorites[a.id] ? 1 : 0;
         const bFav = favorites[b.id] ? 1 : 0;
         if (aFav !== bFav) return bFav - aFav;
         
         // 2. ផ្តល់អាទិភាពលើសេវាកម្មសំខាន់ៗ (ប៉ូលិស ពេទ្យ សាលារៀន ជាដាច់ខាតត្រូវនៅខាងលើគេបង្អស់ Priority 3)
         const getPri = (cat) => {
             const c = String(cat || '').trim();
             if (['ប៉ូលិស', 'មន្ទីរពេទ្យ', 'ពេទ្យ', 'សាលារៀន'].includes(c)) return 3;
             if (['ឃុំ', 'សង្កាត់'].includes(c)) return 2;
             return 1;
         };
         const aPri = getPri(a.category);
         const bPri = getPri(b.category);
         if (aPri !== bPri) return bPri - aPri;

         // 3. ទិន្នន័យបញ្ចូលថ្មីៗនៅខាងលើ
         return (b.timestamp || 0) - (a.timestamp || 0);
      });
  }, [filtered, favorites]);

  const handleOpenAdd = () => {
    if (!isAdmin && (!profile?.username || profile?.username === 'ភ្ញៀវ')) {
       showToast('សូមកំណត់ឈ្មោះគណនីជាមុនសិន ដើម្បីអាចបញ្ចូលទិន្នន័យបាន', 'error');
       setCurrentView('account');
       return;
    }
    if (onLogAction) onLogAction('action_add', 'ចុចបន្ថែមទិន្នន័យ', 'បើកផ្ទាំងបន្ថែមទិន្នន័យ');
    onOpenAddModal();
  };

  const handleFindMyLocation = () => {
      if (onLogAction) onLogAction('action_map', 'ចុចរកទីតាំងខ្ញុំ', 'ស្វែងរកទីតាំង GPS ជិតខ្ញុំ');
      setIsLocating(true);

      const applyNearestLocation = (lat, lng, accuracy = null, heading = null, speed = null) => {
          const latitude = Number(lat);
          const longitude = Number(lng);
          if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || (latitude === 0 && longitude === 0)) {
              setIsLocating(false);
              showToast('មិនអាចកំណត់កូអរដោនេ GPS បានទេ។', 'error');
              return;
          }
          if (onSaveGps) {
              onSaveGps({ lat: latitude, lng: longitude, accuracy, heading, speed });
          } else {
              saveCachedGps({ lat: latitude, lng: longitude, accuracy });
          }

          // រកទីតាំងជិតបំផុតក្នុងប្រព័ន្ធដោយប្រើចម្ងាយពិត (គាំទ្រទាំងលេខ និងអក្សរ)
          let nearestLoc = null;
          let minDistance = Infinity;
          (locations || []).forEach(loc => {
              const lLat = Number(loc?.coords?.lat);
              const lLng = Number(loc?.coords?.lng);
              if (Number.isFinite(lLat) && Number.isFinite(lLng) && !(lLat === 0 && lLng === 0)) {
                  const R = 6371;
                  const dLat = (lLat - latitude) * Math.PI / 180;
                  const dLon = (lLng - longitude) * Math.PI / 180;
                  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                            Math.cos(latitude * Math.PI / 180) * Math.cos(lLat * Math.PI / 180) *
                            Math.sin(dLon / 2) * Math.sin(dLon / 2);
                  const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                  if (dist < minDistance) {
                      minDistance = dist;
                      nearestLoc = loc;
                  }
              }
          });

          setIsLocating(false);
          if (nearestLoc && (nearestLoc.commune || nearestLoc.village || nearestLoc.district)) {
              const comm = safeStr(nearestLoc.commune).trim();
              const vill = safeStr(nearestLoc.village).trim();
              const distLabel = Number.isFinite(minDistance) ? ` (~${minDistance.toFixed(1)} km)` : '';
              showToast(`📍 អ្នកកំពុងស្ថិតនៅ${comm ? ` ឃុំ: ${comm}` : ''}${vill ? ` ភូមិ: ${vill}` : ''}${distLabel}`, 'success', 5000);
              if (nearestLoc.district === 'រតនមណ្ឌល') setActiveTab('រតនមណ្ឌល');
              else setActiveTab('ស្រុកផ្សេងៗ');
              setActiveFilter('ទាំងអស់');
              if (setSearchQuery) {
                  // បង្ហាញគ្រប់សេវាកម្មជុំវិញក្នុងឃុំ (ពេទ្យ ប៉ូលិស សាលា ភូមិ)
                  setSearchQuery(comm || vill || safeStr(nearestLoc.district).trim());
              }
          } else {
              showToast('មិនអាចកំណត់ទីតាំងភូមិ/ឃុំបានទេ ដោយសារខ្វះទិន្នន័យ GPS ក្នុងប្រព័ន្ធ។', 'error');
          }
      };

      const useFallbackOrError = (err) => {
          if (err && err.code === 1) {
              setIsLocating(false);
              try { localStorage.setItem(GPS_PERM_KEY, 'denied'); } catch {}
              showToast('សូមអនុញ្ញាតសិទ្ធិប្រើប្រាស់ Location ឧបករណ៍របស់អ្នកជាមុនសិន', 'error');
              return;
          }
          // សាកល្បងម្ដងទៀតដោយ Balanced Accuracy (សម្រាប់ពេលនៅក្នុងផ្ទះ/អគារ)
          navigator.geolocation.getCurrentPosition(
              (pos) => applyNearestLocation(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, pos.coords.heading, pos.coords.speed),
              () => {
                  const cached = (gpsCoords && Number.isFinite(Number(gpsCoords.lat)) && Number.isFinite(Number(gpsCoords.lng))) ? gpsCoords : readCachedGps();
                  if (cached) {
                      applyNearestLocation(cached.lat, cached.lng, cached.accuracy);
                  } else {
                      setIsLocating(false);
                      showToast('មិនអាចចាប់សញ្ញា GPS បានទេ សូមសាកល្បងម្ដងទៀត។', 'error');
                  }
              },
              { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
          );
      };

      if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
              (pos) => applyNearestLocation(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, pos.coords.heading, pos.coords.speed),
              useFallbackOrError,
              { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 }
          );
      } else {
          setIsLocating(false);
          showToast('ឧបករណ៍របស់អ្នកមិនគាំទ្រ GPS ទេ', 'error');
      }
  };

  return (
    <div className="space-y-3 mt-1 flex-1 font-khmer font-medium">
      <div className="flex flex-row items-center justify-between gap-2 w-full mb-1">
         <h1 className="text-[14.5px] font-black px-1 text-[#0F2B5C] border-l-4 border-[#38BDF8] pl-2 shrink-0">ព័ត៌មាន</h1>
         <div className="flex justify-end items-center gap-1.5 flex-wrap flex-1">
            <button onClick={handleFindMyLocation} disabled={isLocating} className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2.5 py-2 rounded-lg font-bold flex items-center gap-1 text-[11px] shadow-sm hover:bg-emerald-100 transition-colors whitespace-nowrap">
                {isLocating ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <MapPin className="w-3.5 h-3.5"/>} ទីតាំងខ្ញុំ
            </button>
            <button onClick={() => { setIsHowToModalOpen(true); if (onLogAction) onLogAction('action_guide', 'ចុចមើលរបៀបប្រើប្រាស់', 'របៀបប្រើប្រាស់ Web App'); }} className="bg-white text-[#0F2B5C] border border-slate-200 px-2.5 py-2 rounded-lg font-bold flex items-center gap-1 text-[11px] shadow-sm hover:bg-slate-50 transition-colors whitespace-nowrap">
                <Info className="w-3.5 h-3.5"/> របៀបប្រើប្រាស់
            </button>
            <button onClick={handleOpenAdd} className="btn-gradient px-2.5 py-2 rounded-lg font-bold flex items-center gap-1 text-[11px] shadow-sm whitespace-nowrap text-white">
                <Plus className="w-3.5 h-3.5"/> បន្ថែម
            </button>
         </div>
      </div>

      <div className="flex bg-white border border-slate-200 p-1 rounded-xl shadow-sm">
         {['រតនមណ្ឌល', 'ស្រុកផ្សេងៗ'].map(tab => (
             <button key={tab} onClick={() => { setActiveTab(tab); if (onLogAction) onLogAction('action_filter', 'ចុចមើលតំបន់', tab); }} className={`flex-1 py-1.5 rounded-lg text-[13px] font-black transition-all ${activeTab === tab ? 'bg-slate-100 text-[#0F2B5C] shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}>{tab}</button>
         ))}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-1">
        {['ទាំងអស់', 'ឃុំ', 'ភូមិ', 'ប៉ូលីស', 'ពេទ្យ', 'សាលារៀន'].map(cat => (
          <button key={cat} onClick={() => { setActiveFilter(cat); if (onLogAction) onLogAction('action_filter', 'ចុចមើលប្រភេទទិន្នន័យ', cat); }} className={`px-3.5 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap border shadow-sm ${activeFilter === cat ? 'bg-[#0F2B5C] text-white border-transparent' : 'bg-white text-slate-600 border-slate-200'}`}>{cat}</button>
        ))}
      </div>
      
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {sortedFiltered.length === 0 ? (
          isFetchingData ? (
              <div className="col-span-full grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 w-full">
                  {[1,2,3,4,5,6].map(i => (
                      <div key={i} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[220px] animate-pulse">
                          <div className="w-full aspect-[16/10] bg-slate-200 shrink-0"></div>
                          <div className="p-3 flex flex-col gap-2 flex-1">
                              <div className="h-3 bg-slate-200 rounded-md w-1/3"></div>
                              <div className="h-4 bg-slate-200 rounded-md w-3/4 mt-1"></div>
                              <div className="h-2.5 bg-slate-200 rounded-md w-1/2 mt-2"></div>
                              <div className="h-2.5 bg-slate-200 rounded-md w-full mt-1"></div>
                          </div>
                      </div>
                  ))}
              </div>
          ) : (
              <div className="col-span-full flex flex-col items-center justify-center py-10 bg-white rounded-xl border border-dashed border-slate-200 shadow-sm">
                 <MapPin className="w-8 h-8 text-slate-300 mb-2" />
                 <p className="font-bold text-[12px] text-slate-500">គ្មានទិន្នន័យ</p>
              </div>
          )
        ) : (
          sortedFiltered.map(loc => loc && (
            <LocationCard key={loc.id} location={loc} isFavorite={!!favorites[loc.id]} onToggleFavorite={() => toggleFavorite(loc.id)} onClick={() => onOpenLocation(loc)} />
          ))
        )}
      </div>

      {isHowToModalOpen && (
         <HowToUseModal onClose={() => setIsHowToModalOpen(false)} data={howToData} />
      )}
    </div>
  );
};

const ReportsView = ({ locations = [], usersList = [], appStats = {}, db, appId, authReady = true, language }) => {
  const isEn = (language || (typeof localStorage !== 'undefined' ? localStorage.getItem('tp_app_lang') : 'kh')) === 'en';
  const [adj, setAdj] = useState(() => loadFastCacheSync('report_adjust', { registeredBase: null, months: {} }));
  useEffect(() => {
    if (!db || !appId || !authReady) return;
    const unsub = onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'report_adjust'), snap => {
      if (snap.exists()) {
        const next = { registeredBase: null, months: {}, ...snap.data() };
        setAdj(next);
        saveFastCache('report_adjust', next, null, null, 500);
      }
    }, () => {});
    return () => unsub();
  }, [db, appId, authReady]);
  
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-11 (តុលា = 9, វិច្ឆិកា = 10)

  const startOfMonthMs = new Date(currentYear, currentMonth, 1).getTime();
  const startOfYearMs = new Date(currentYear, 0, 1).getTime();
  const locsThisMonth = (locations || []).filter(l => l && (l.timestamp || 0) >= startOfMonthMs).length;
  const locsThisYear = (locations || []).filter(l => l && (l.timestamp || 0) >= startOfYearMs).length;

  const khmerMonths = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
  const displayMonths = isEn ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : khmerMonths;

  // ទិន្នន័យពិតខែចាស់ (index: មិថុនា=5 ... តុលា=9)
  const DEFAULT_BASE_USERS = { 5: 5, 6: 50, 7: 203, 8: 802, 9: 12 };
const baseOf = (i) => (adj.months && adj.months[i] !== undefined && adj.months[i] !== '')
  ? Number(adj.months[i]) : (DEFAULT_BASE_USERS[i] || 0);
const BASE_REGISTERED_TOTAL = (adj.registeredBase !== null && adj.registeredBase !== undefined)
  ? Number(adj.registeredBase) : 1093;

  const tsMs = (t) => {
    if (!t) return 0;
    if (typeof t === 'object') { if (t.toMillis) return t.toMillis(); if (t.seconds) return t.seconds * 1000; }
    let n = Number(t);
    if (!n) n = new Date(t).getTime();
    if (n && n < 1e11) n *= 1000;
    return n || 0;
  };
  const entriesOf = (index) => (locations || []).filter(l => {
    if (!l) return false;
    const d = new Date(tsMs(l.timestamp));
    return d.getFullYear() === currentYear && d.getMonth() === index;
  }).length;

  // អ្នកប្រើជាក់ស្តែងត្រូវរាប់ចូលខែបច្ចុប្បន្នដោយស្វ័យប្រវត្តិ (វិច្ឆិកា → ខែ ១១, ធ្នូ → ខែ ១២ ...)
  const liveOf = (index) => appStats?.monthly?.[`${currentYear}-${String(index + 1).padStart(2, '0')}`] || 0;

  const monthlyData = displayMonths.map((name, index) => ({
  name,
  users: baseOf(index) + liveOf(index),
  entries: entriesOf(index),
}));

  const liveOfKey = (y, mIdx) => appStats?.monthly?.[`${y}-${String(mIdx + 1).padStart(2, '0')}`] || 0;
  const historicalLiveTotal = liveOfKey(2026, 9) + liveOfKey(2026, 10);
  const registeredBaseAndHistorical = BASE_REGISTERED_TOTAL + historicalLiveTotal;
  const registeredNewCount = Number(appStats?.registeredNewCount || 0);
  const guestSkipCount = Number(appStats?.guestSkipCount || 0);

  const registeredTotal = registeredBaseAndHistorical + registeredNewCount;
  const usersThisMonth = monthlyData[currentMonth].users;
  const juneToNov2026Users = [5, 6, 7, 8, 9, 10].reduce((s, idx) => s + baseOf(idx) + liveOfKey(2026, idx), 0);
  const baseSkipUsers = Math.max(0, juneToNov2026Users - registeredBaseAndHistorical);
  const skipUsersTotal = baseSkipUsers + guestSkipCount;
  const usersJuneToNow = registeredTotal + skipUsersTotal;

  const stats = [
    { label: 'អ្នកចុះឈ្មោះប្រើប្រាស់', count: registeredTotal, color: 'text-slate-800', desc: 'សរុបតាំងពីដើម' },
    { label: 'អ្នកប្រើប្រាស់ (ខែនេះ)', count: usersThisMonth, color: 'text-sky-500', desc: `ក្នុងខែទី ${currentMonth + 1}` },
    { label: 'ចំនួនដងចូលអ្នកប្រើប្រាស់ទាំងអស់+ អ្នកចុចរំលង', count: usersJuneToNow, subCount: `អ្នកចុចរំលង: ${skipUsersTotal}`, color: 'text-indigo-600', desc: `ក្នុងឆ្នាំ ${currentYear}` },
    { label: 'ទីតាំងសរុប', count: (locations || []).length, color: 'text-slate-800', desc: 'សរុបតាំងពីដើម' },
    { label: 'ទីតាំងបញ្ចូល (ខែនេះ)', count: locsThisMonth, color: 'text-[#10b981]', desc: `ក្នុងខែទី ${currentMonth + 1}` },
    { label: 'ទីតាំងបញ្ចូល (ឆ្នាំនេះ)', count: locsThisYear, color: 'text-rose-500', desc: `ក្នុងឆ្នាំ ${currentYear}` },
  ];

  // ... ទុក return (...) ខាងក្រោមដូចដើម

  return (
    <div className="space-y-4 pt-1 w-full font-khmer pb-6">
      <h1 className="text-[13px] md:text-[15px] font-black text-[#0F2B5C] border-l-4 border-[#0F2B5C] pl-2">របាយការណ៍ទិន្នន័យជាក់ស្ដែង</h1>
      
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
         {stats.map((s, i) => (
           <div key={i} className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200 relative overflow-hidden flex flex-col justify-between min-h-[75px]">
              <p className="text-[10px] md:text-[11px] font-bold text-slate-500 leading-normal mb-1">{s.label}</p>
              <h3 className="text-xl md:text-2xl font-black mt-auto">{s.count}</h3>
              {s.subCount && (
                <p className="text-[10.5px] font-bold text-slate-600 mt-1">{s.subCount}</p>
              )}
              <p className="text-[9px] text-slate-400 mt-0.5">{s.desc}</p>
           </div>
         ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-1">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col">
           <h3 className="text-[11.5px] md:text-[12px] font-bold text-slate-800 mb-3 border-l-2 border-[#38BDF8] pl-2">កំណើនអ្នកប្រើប្រាស់ប្រចាំឆ្នាំ</h3>
           <div className="w-full touch-pan-y" style={{ height: 220 }}>
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={monthlyData} margin={{ top: 18, right: 4, left: -18, bottom: 0 }}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                   <XAxis dataKey="name" interval={0} axisLine={false} tickLine={false} tick={{fontSize: isEn ? 9 : 8, fill: '#64748b', fontFamily: isEn ? 'system-ui, -apple-system, sans-serif' : 'Noto Sans Khmer'}} />
                   <YAxis axisLine={false} tickLine={false} tick={{fontSize: 9, fill: '#64748b'}} />
                   <Tooltip cursor={false} contentStyle={{fontSize: '11px', borderRadius: '8px'}} />
                   <Bar dataKey="users" fill="#38BDF8" radius={[3,3,0,0]} barSize={14}>
                     <LabelList dataKey="users" position="top" formatter={(v) => (v > 0 ? v : '')} style={{ fontSize: 9, fontWeight: 800, fill: '#0F2B5C' }} />
                   </Bar>
                 </BarChart>
               </ResponsiveContainer>
            </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col">
           <h3 className="text-[11.5px] md:text-[12px] font-bold text-slate-800 mb-3 border-l-2 border-[#0F2B5C] pl-2">ស្ថិតិទីតាំងដែលបានបញ្ចូល</h3>
           <div className="w-full touch-pan-y" style={{ height: 220 }}>
               <ResponsiveContainer width="100%" height="100%">
                 <LineChart data={monthlyData} margin={{ top: 18, right: 8, left: -18, bottom: 0 }}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                   <XAxis dataKey="name" interval={0} axisLine={false} tickLine={false} tick={{fontSize: isEn ? 9 : 8, fill: '#64748b', fontFamily: isEn ? 'system-ui, -apple-system, sans-serif' : 'Noto Sans Khmer'}} />
                   <YAxis axisLine={false} tickLine={false} tick={{fontSize: 9, fill: '#64748b'}} />
                   <Tooltip contentStyle={{fontSize: '11px', borderRadius: '8px'}} />
                    <Line type="monotone" dataKey="entries" stroke="#0F2B5C" strokeWidth={2} dot={{r: 3, fill: '#0F2B5C'}}>
                     <LabelList dataKey="entries" position="top" formatter={(v) => (v > 0 ? v : '')} style={{ fontSize: 9, fontWeight: 800, fill: '#0F2B5C' }} />
                   </Line>
                 </LineChart>
               </ResponsiveContainer>
            </div>
        </div>
      </div>
    </div>
  );
};


// Category Color mapping helpers - Khmer Traditional Mixed Palette
const getCategoryTheme = (category) => {
   const cat = String(category || '').trim();
   
   // ប៉ូលិស: ខៀវ (Blue)
   if (cat === 'ប៉ូលិស') return { 
       badge: 'bg-blue-50 text-blue-600 border-blue-100',
       solid: 'bg-blue-500 text-white border-blue-600 shadow-sm',
       icon: 'text-blue-500',
       emoji: '🛡️'
   };
   
   // មន្ទីរពេទ្យ: ក្រហម/ផ្កាឈូក (Red/Rose)
   if (cat === 'មន្ទីរពេទ្យ' || cat === 'ពេទ្យ') return { 
       badge: 'bg-rose-50 text-rose-600 border-rose-100',
       solid: 'bg-rose-500 text-white border-rose-600 shadow-sm',
       icon: 'text-rose-500',
       emoji: '🏥'
   };
   
   // សាលារៀន: លឿងទុំ (Amber)
   if (cat === 'សាលារៀន') return { 
       badge: 'bg-amber-50 text-amber-600 border-amber-100',
       solid: 'bg-amber-500 text-white border-amber-600 shadow-sm',
       icon: 'text-amber-500',
       emoji: '🎓'
   };
   
   // ឃុំ/សង្កាត់: បៃតង (Emerald)
   if (cat === 'ឃុំ' || cat === 'សង្កាត់') return { 
       badge: 'bg-emerald-50 text-emerald-600 border-emerald-100',
       solid: 'bg-emerald-500 text-white border-emerald-600 shadow-sm',
       icon: 'text-emerald-500',
       emoji: '🏛️'
   };
   
   // ភូមិ: ស្វាយ/Indigo
   if (cat === 'ភូមិ') return { 
       badge: 'bg-indigo-50 text-indigo-600 border-indigo-100',
       solid: 'bg-indigo-500 text-white border-indigo-600 shadow-sm',
       icon: 'text-indigo-500',
       emoji: '🏘️'
   };
   
   // ផ្សេងៗ: ប្រផេះ (Slate)
   return { 
       badge: 'bg-slate-50 text-slate-600 border-slate-100',
       solid: 'bg-slate-500 text-white border-slate-600 shadow-sm',
       icon: 'text-slate-500',
       emoji: '📍'
   };
};

const base64ToBlobUrl = (base64Data, mimeType = 'audio/webm') => {
  try {
    const splitData = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const byteCharacters = atob(splitData);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: mimeType });
    return URL.createObjectURL(blob);
  } catch (e) {
    return base64Data;
  }
};

// Telegram-styled Voice Note Player UI component (Premium Design)
const TelegramVoiceBubble = ({ audioUrl, durationSec = 10, durationStr = '0:10', messageId, activeAudioId, setActiveAudioId, isMe }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef(null);

  const localBlobUrl = useMemo(() => {
    if (audioUrl && audioUrl.startsWith('data:')) {
      return base64ToBlobUrl(audioUrl);
    }
    return audioUrl;
  }, [audioUrl]);

  // Realistic Telegram Waveform Pattern (Centered bars)
  const waveformHeights = [
    15, 25, 40, 60, 45, 30, 20, 35, 55, 80, 100, 75, 45, 30, 
    40, 70, 90, 60, 40, 25, 45, 65, 85, 50, 30, 20, 15, 10
  ];

  useEffect(() => {
    if (activeAudioId !== messageId && isPlaying) {
      setIsPlaying(false);
      audioRef.current?.pause();
    }
  }, [activeAudioId, messageId, isPlaying]);

  const togglePlayback = (e) => {
    e.stopPropagation();
    if (!audioRef.current) return;
    try {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        setActiveAudioId(messageId);
        audioRef.current.playbackRate = 1.0; 
        audioRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
    } catch (err) {}
  };

  const handleTimelineClick = (e) => {
    e.stopPropagation();
    if (!audioRef.current || !durationSec) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const widthPercentage = Math.max(0, Math.min(1, clickX / rect.width));
    const targetTime = widthPercentage * durationSec;
    audioRef.current.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  const currentProgressPercent = durationSec > 0 ? (currentTime / durationSec) * 100 : 0;

  // Adaptive Colors based on Sender/Receiver
  const playBtnBg = isMe ? 'bg-white text-[#0F2B5C]' : 'bg-[#38BDF8] text-white';
  const playedColor = isMe ? '#ffffff' : '#38BDF8';
  const unplayedColor = isMe ? 'rgba(255,255,255,0.3)' : '#CBD5E1';
  const textColor = isMe ? 'text-sky-100' : 'text-slate-400';

  return (
    <div className="flex items-center gap-3 select-none font-khmer min-w-[210px] sm:w-[240px] pt-1">
      <audio 
        ref={audioRef} 
        src={localBlobUrl} 
        preload="auto"
        onTimeUpdate={(e) => setCurrentTime(e.target.currentTime)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
          if (activeAudioId === messageId) setActiveAudioId(null);
        }}
        className="hidden"
      />

      <button 
        type="button" 
        onClick={togglePlayback}
        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 shadow-sm transition-transform active:scale-95 ${playBtnBg}`}
      >
        {isPlaying ? <Pause className="w-5 h-5 fill-current"/> : <Play className="w-5 h-5 fill-current ml-1" />}
      </button>

      <div className="flex-1 min-w-0 flex flex-col justify-center gap-1">
        <div 
          className="flex items-center gap-[2px] h-[30px] cursor-pointer" 
          onClick={handleTimelineClick}
        >
          {waveformHeights.map((h, index) => {
            const barProgressPoint = (index / waveformHeights.length) * 100;
            const isPlayed = currentProgressPercent >= barProgressPoint;
            return (
              <div 
                key={index} 
                className="w-[3px] rounded-full transition-colors duration-150" 
                style={{
                  height: `${Math.max(15, h)}%`,
                  backgroundColor: isPlayed ? playedColor : unplayedColor
                }} 
              />
            );
          })}
        </div>

        <div className="flex justify-between items-center mt-0.5">
          <span className={`text-[11px] font-bold ${textColor} tracking-wide`}>
            {isPlaying 
              ? `${Math.floor(currentTime / 60)}:${Math.floor(currentTime % 60).toString().padStart(2, '0')}` 
              : durationStr
            }
          </span>
        </div>
      </div>
    </div>
  );
};

// Fullscreen Image Overlay modal
const ImageModal = ({ imageUrl, onClose }) => {
  if (!imageUrl) return null;
  return (
    <div className="fixed inset-0 z-[3000] bg-black/95 flex justify-center items-center p-0">
      <div className="absolute top-[60px] right-5 z-20">
        <button onClick={onClose} className="text-white bg-white/20 p-2.5 rounded-full shadow-lg active:scale-95 transition-transform backdrop-blur-md border border-white/30">
          <X className="w-6 h-6" />
        </button>
      </div>
      <img src={imageUrl} alt="fullscreen" className="max-w-full max-h-[100dvh] object-contain" />
    </div>
  );
};

const ChatView = ({ chats = [], user, profile, showToast, db, appId, setCurrentView, isAdmin, chatTargets = [], myContacts = [], friendRequests = [], dbRegions, gpsStatus, captureGps, gpsCoords, usersList = [], activeChatUser, setActiveChatUser, isSoundMuted, setIsSoundMuted, startRealCall }) => {  const myChatId = isAdmin ? 'admin_ramit_fixed_uid' : (user?.uid || 'guest_uid');
  const myChatName = isAdmin ? 'ADMIN-PAGE' : profile?.username;
  const myChatAvatar = isAdmin ? (usersList.find(u => u.id === 'admin_ramit_fixed_uid')?.avatar || profile?.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png') : profile?.avatar;

  const [msgText, setMsgText] = useState('');
  const [showAttachMenu, setShowAttachMenu] = useState(false);

  // Hidden requests local state for instant UI updates
  const [hiddenRequests, setHiddenRequests] = useState({});
  const [sentRequests, setSentRequests] = useState({});
  const [swipedContactId, setSwipedContactId] = useState(null);
  const touchStartX = useRef(null);

  // Filter dropdown states
  const [localFilterActive, setLocalFilterActive] = useState(false);
  const [showUserSearch, setShowUserSearch] = useState(false);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedCommune, setSelectedCommune] = useState('');
  const [selectedVillage, setSelectedVillage] = useState('');
  
  const fileInputRef = useRef(null);
  const [activeAudioId, setActiveAudioId] = useState(null);

  // Voice note recording states
  const [recordingState, setRecordingState] = useState('idle');
  const [recordDuration, setRecordDuration] = useState(0);
  const recordTimerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingStreamRef = useRef(null);
  const [pulseWaves, setPulseWaves] = useState(Array(15).fill(4));
  const pulseIntervalRef = useRef(null);

  // Message modification overlays
  const [selectedActionMsg, setSelectedActionMsg] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [editInput, setEditInput] = useState('');
  const [fullscreenImage, setFullscreenImage] = useState(null);
  const scrollContainerRef = useRef(null);

  // Reference for tracking long-press intervals
  const pressTimerRef = useRef({});

  // Scroll to bottom of chat list
  useEffect(() => {
      if (scrollContainerRef.current) {
         scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
      }
  }, [chats, activeChatUser, recordingState]);
  // Mark unseen chat messages targeting the current user as read
  useEffect(() => {
    if (!db || !user || !activeChatUser) return;
    const unseenMsgs = chats.filter(c => c && c.target === myChatId && c.userId === activeChatUser.id && !c.seen);
    unseenMsgs.forEach(async msg => {
       await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA', msg.id), { seen: true }).catch(()=>{});
    });
  }, [chats, activeChatUser, myChatId, db]);

  // Handle Long Press Start (Telegram style)
  const handlePressStart = (msg) => {
    if (pressTimerRef.current[msg.id]) {
      clearTimeout(pressTimerRef.current[msg.id]);
    }
    
    pressTimerRef.current[msg.id] = setTimeout(() => {
      if (isAdmin || msg.userId === myChatId) {
        if (navigator.vibrate) {
          navigator.vibrate(60);
        }
        setSelectedActionMsg(msg);
      }
    }, 550);
  };

  // Handle Long Press End/Cancel
  const handlePressEnd = (msg) => {
    if (pressTimerRef.current[msg.id]) {
      clearTimeout(pressTimerRef.current[msg.id]);
      delete pressTimerRef.current[msg.id];
    }
  };

  // Send textual messages
  const handleSend = async () => {
    if (!profile?.username || profile?.username === 'ភ្ញៀវ') {
       showToast('សូមកំណត់ឈ្មោះគណនីសិន', 'error');
       setCurrentView('account');
       return;
    }
    if (!msgText.trim()) return;
    
    const userMessage = msgText;
    setMsgText('');

    if (containsAbuse(userMessage)) {
       showToast('ពាក្យសម្តីមិនសមរម្យត្រូវបានរកឃើញ! គណនីត្រូវបានផ្ញើជូន Admin ពិនិត្យ', 'error');
       
       if (db) {
          await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', user.uid), { warnings: increment(1) }).catch(()=>{});
          await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), {
             targetId: user.uid,
             title: 'ការព្រមានការប្រើប្រាស់ពាក្យសំដី ⚠️',
             msg: 'អ្នកបានប្រើប្រាស់ពាក្យពេចន៍មិនសមរម្យ។',
             type: 'error',
             timestamp: Date.now()
          }).catch(()=>{});
          if ((profile.warnings || 0) >= 1) {
             await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', user.uid), { isBanned: true }).catch(()=>{});
          }
       }
       return;
    }

    if (!db) return showToast('បច្ចុប្បន្នកំពុងស្ថិតក្នុង Offline Sandbox', 'info');

    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA'), {
      text: userMessage, 
      msgType: 'text',
      target: activeChatUser?.id, 
      userId: myChatId, 
      userName: myChatName, 
      seen: false,
      edited: false,
      timestamp: Date.now()
    }).catch(()=>{});
  };

  // Start microphone capture recording pipeline
  const startRecordingService = async (e) => {
    if (e && e.cancelable) e.preventDefault();

    if (!profile?.username || profile?.username === 'ភ្ញៀវ') {
       showToast('សូមកំណត់ឈ្មោះគណនីសិន', 'error');
       setCurrentView('account');
       return;
    }

    setRecordingState('recording');
    setRecordDuration(0);
    audioChunksRef.current = [];

    pulseIntervalRef.current = setInterval(() => {
      setPulseWaves(prev => prev.map(() => Math.floor(Math.random() * 20) + 4));
    }, 100);

    recordTimerRef.current = setInterval(() => {
      setRecordDuration(prev => prev + 1);
    }, 1000);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      recordingStreamRef.current = stream;

      let chosenMime = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(chosenMime)) chosenMime = 'audio/ogg;codecs=opus';
      if (!MediaRecorder.isTypeSupported(chosenMime)) chosenMime = 'audio/mp4';
      if (!MediaRecorder.isTypeSupported(chosenMime)) chosenMime = '';

      const options = chosenMime ? { mimeType: chosenMime } : undefined;
      const recorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        clearInterval(recordTimerRef.current);
        clearInterval(pulseIntervalRef.current);

        const collectedDuration = recordDuration;
        if (collectedDuration < 1) {
          cleanRecordingStreams();
          return;
        }

        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: chosenMime || 'audio/wav' });
          if (!db) {
            showToast('មិនអាចផ្ញើក្នុង Offline Sandbox ទេ');
            cleanRecordingStreams();
            return;
          }

          const reader = new FileReader();
          reader.onloadend = async () => {
            const finalAudioUrl = reader.result;
            const durationString = `${Math.floor(collectedDuration / 60)}:${(collectedDuration % 60).toString().padStart(2, '0')}`;
            await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA'), {
              text: '',
              msgType: 'audio',
              durationSec: collectedDuration,
              duration: durationString,
              audioUrl: finalAudioUrl,
              target: activeChatUser?.id,
              userId: myChatId,
              userName: myChatName,
              seen: false,
              timestamp: Date.now()
            });
          };
          reader.readAsDataURL(audioBlob);

        } catch (err) {
          showToast('មានបញ្ហាក្នុងការផ្ញើសារសំឡេង', 'error');
        }
        cleanRecordingStreams();
      };

      recorder.start();
    } catch (err) {
      showToast('សូមអនុញ្ញាតសិទ្ធិប្រើប្រាស់ Microphone', 'error');
      cleanRecordingStreams();
    }
  };

  const cleanRecordingStreams = () => {
    setRecordingState('idle');
    clearInterval(recordTimerRef.current);
    clearInterval(pulseIntervalRef.current);
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach(track => track.stop());
    }
    recordingStreamRef.current = null;
    mediaRecorderRef.current = null;
  };

  const stopAndCleanRecorder = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop(); // នេះនឹងបញ្ឆេះ onstop event ដែលនឹងផ្ញើសំឡេង
    } else {
      cleanRecordingStreams();
    }
  };

  // Push GPS coordinates directly inside active chats
  const handleSendLocation = () => {
      setShowAttachMenu(false);
      if (!gpsCoords) {
         showToast('សូមចុចបើកចាប់យក GPS ឧបករណ៍របស់អ្នកជាមុនសិន!', 'error');
         captureGps();
         return;
      }
      if (!db) return showToast('មិនអាចផ្ញើទីតាំងបានទេក្នុង Sandbox Mode', 'info');
      addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA'), {
         msgType: 'location',
         senderCoords: { lat: gpsCoords.lat, lng: gpsCoords.lng },
         mapUrl: `https://www.google.com/maps?q=${gpsCoords.lat},${gpsCoords.lng}`,
         targetName: activeChatUser?.label || 'គោលដៅ',
         target: activeChatUser?.id,
         userId: myChatId,
         userName: myChatName,
         seen: false,
         timestamp: Date.now()
      }).then(() => showToast('ផ្ញើទីតាំងជោគជ័យ', 'success')).catch(()=>{});
  };

  // Attach images from phone gallery/camera roll
  const handleFileChange = (e) => {
     const file = e.target.files[0];
     if (!file) return;
     const reader = new FileReader();
     reader.onload = async (event) => {
         if (!db) return showToast('មិនអាចផ្ញើឯកសារក្នុង Sandbox Mode បានទេ', 'info');
         await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA'), {
            text: '',
            msgType: 'image',
            imageUrl: event.target.result,
            target: activeChatUser?.id,
            userId: myChatId,
            userName: myChatName,
            seen: false,
            timestamp: Date.now()
         }).catch(()=>{});
         showToast('ផ្ញើររូបភាពជោគជ័យ');
         setShowAttachMenu(false);
     };
     reader.readAsDataURL(file);
  };

  // Wipe selected messages
  const deleteMessage = async (msgId) => {
      setSelectedActionMsg(null);
      if (db) await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA', msgId)).catch(()=>{});
  };

  const startEditMessage = (msg) => {
     setSelectedActionMsg(null);
     setEditingMsg(msg);
     setEditInput(msg.text);
  };

  const saveEditedMessage = async () => {
     if (!editInput.trim()) return showToast('អត្ថបទមិនអាចទទេរបានទេ', 'error');
     if (db && editingMsg) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA', editingMsg.id), {
           text: editInput.trim(),
           edited: true
        }).catch(()=>{});
     }
     setEditingMsg(null);
     setEditInput('');
  };

  // Connect contact to private friend database mapping
  const handleConnectPrivateUser = async (targetUser) => {
     if (!db || !user) return;
     try {
       if (myContacts.find(c => c.id === targetUser.id)) {
          return showToast('អ្នកទាំងពីរជាមិត្តភក្តិនឹងគ្នារួចហើយ', 'info');
       }
       // ផ្ញើសំណើរសុំធ្វើមិត្ត ជំនួសឲ្យការ Add ចូលភ្លាមៗ
       await setDoc(doc(db, 'artifacts', appId, 'users', targetUser.id, 'friend_requests', myChatId), {
          id: myChatId,
          label: myChatName,
          avatar: myChatAvatar,
          timestamp: Date.now()
       });
       setSentRequests(prev => ({ ...prev, [targetUser.id]: true }));
       showToast(`បានផ្ញើសំណើរសុំធ្វើមិត្តទៅកាន់ ${targetUser.username} រួចរាល់!`, 'success');
     } catch (err) {
       showToast('មានបញ្ហាក្នុងការផ្ញើសំណើរ', 'error');
     }
  };

  const handleAcceptRequest = async (req) => {
      setHiddenRequests(prev => ({ ...prev, [req.id]: true })); // Hide instantly
      if (!db || !user) return;
      await setDoc(doc(db, 'artifacts', appId, 'users', myChatId, 'contacts', req.id), {
          id: req.id,
          label: req.label,
          avatar: req.avatar,
          timestamp: Date.now()
      });
      await setDoc(doc(db, 'artifacts', appId, 'users', req.id, 'contacts', myChatId), {
          id: myChatId,
          label: myChatName,
          avatar: myChatAvatar,
          timestamp: Date.now()
      });
      await deleteDoc(doc(db, 'artifacts', appId, 'users', myChatId, 'friend_requests', req.id));
      showToast(`អ្នក និង ${req.label} បានក្លាយជាមិត្តភក្តិ!`, 'success');
  };

  const handleDeclineRequest = async (req) => {
      setHiddenRequests(prev => ({ ...prev, [req.id]: true })); // Hide instantly
      if (!db || !user) return;
      await deleteDoc(doc(db, 'artifacts', appId, 'users', myChatId, 'friend_requests', req.id));
  };

  const handleRemoveFriend = async (contact) => {
      const ok = window.confirm(`តើអ្នកពិតជាចង់លុប ${contact.label} ចេញពីបញ្ជីមិត្តភក្តិមែនទេ?`);
      if (!ok) return;
      if (db && user) {
          await deleteDoc(doc(db, 'artifacts', appId, 'users', myChatId, 'contacts', contact.id));
          await deleteDoc(doc(db, 'artifacts', appId, 'users', contact.id, 'contacts', myChatId));
          showToast(`បានលុប ${contact.label} ចេញពីបញ្ជីមិត្តភក្តិ`);
          if (activeChatUser?.id === contact.id) setActiveChatUser(null);
      }
  };
  // Skip the name check block if you are an Admin
  if (!isAdmin && (!profile?.username || profile?.username === 'ភ្ញៀវ')) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center flex-1 font-khmer">
         <div className="w-12 h-12 bg-slate-100 text-[#0F2B5C] rounded-full flex items-center justify-center mb-3"><MessageCircle className="w-6 h-6" /></div>
         <h2 className="text-[14px] font-black mb-1.5 text-slate-800">តម្រូវឲ្យមានឈ្មោះគណនី</h2>
         <p className="text-slate-500 text-[12px] mb-4 max-w-xs font-medium px-4">សូមចូលទៅកាន់គណនីដើម្បីកំណត់ឈ្មោះ មុននឹងប្រើប្រាស់សេវាកម្មរាយការណ៍។</p>
         <button onClick={() => setCurrentView('account')} className="btn-gradient px-4 py-2 rounded-lg font-bold text-[12px]">កំណត់ឈ្មោះឥឡូវនេះ</button>
      </div>
    );
  }

  // Active contact thread lookup layout
  if (!activeChatUser) {
     const availableDistricts = ['រតនមណ្ឌល', ...new Set(chatTargets.map(t => t.district).filter(d => d && d !== 'រតនមណ្ឌល'))];
     const communeList = selectedDistrict && dbRegions?.[selectedDistrict] ? Object.keys(dbRegions[selectedDistrict]) : [];
     const villageList = selectedDistrict && selectedCommune && dbRegions?.[selectedDistrict]?.[selectedCommune] ? dbRegions[selectedDistrict][selectedCommune] : [];

     // Merge default institutional chat threads and private friends list together
     const mergedContacts = (() => {
         const map = new Map();
         chatTargets.forEach(t => map.set(t.id, { ...t, isPrivate: false }));
         myContacts.forEach(c => map.set(c.id, { ...c, isPrivate: true, role: 'មិត្តភក្តិ', district: 'ឯកជន' }));
         
         if (!isAdmin) {
             const adminProfile = usersList.find(u => u.id === 'admin_ramit_fixed_uid') || {};
             map.set('admin_ramit_fixed_uid', {
                 id: 'admin_ramit_fixed_uid',
                 label: 'Admin Support',
                 role: 'អ្នកគ្រប់គ្រងប្រព័ន្ធ',
                 district: 'មជ្ឈមណ្ឌល',
                 avatar: adminProfile.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
                 isDefault: true,
                 isPrivate: false
             });
         }
         return Array.from(map.values());
     })();

     const filteredContacts = mergedContacts.filter(t => {
         if (!t) return false;
         if (t.isDefault) return true;
         if (localFilterActive) {
            if (selectedDistrict && t.district !== selectedDistrict) return false;
            if (selectedCommune && t.commune && t.commune !== selectedCommune) return false;
            if (selectedVillage && t.village && t.village !== selectedVillage) return false;
            return true;
         }
         return true;
     });

     const registeredUsersToShow = (usersList || []).filter(u => u && u.username && u.username !== 'ភ្ញៀវ' && u.id !== myChatId && u.id !== 'admin_ramit_fixed_uid');

     return (
        <div className="flex flex-col h-full bg-white md:rounded-xl md:border md:border-slate-200 overflow-hidden w-full flex-1 font-khmer md:pb-0" style={{ paddingBottom: 'calc(85px + env(safe-area-inset-bottom, 20px))' }}>
           
           {/* Add Friend Interface Container with explicit Back Arrow button */}
           {showUserSearch ? (
              <div className="bg-slate-50 p-3 flex-1 flex flex-col min-h-0 animate-in slide-in-from-top-2">
                  <div className="flex items-center gap-3 mb-3 shrink-0">
                      <button 
                         onClick={() => { setShowUserSearch(false); setUserSearchTerm(''); }} 
                         className="p-1.5 bg-white border border-slate-200 rounded-full text-slate-600 active:scale-95 transition-all"
                      >
                         <ArrowLeft className="w-4.5 h-4.5" />
                      </button>
                      <h3 className="font-black text-[13.5px] text-[#0F2B5C]">ស្វែងរកគណនីមិត្តភក្តិ</h3>
                  </div>

                  <div className="relative mb-3 shrink-0">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                          type="text" 
                          placeholder="ស្វែងរកឈ្មោះសមាជិក..." 
                          value={userSearchTerm}
                          onChange={e => setUserSearchTerm(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-lg py-1.5 pl-8 pr-3 text-[13px] font-bold outline-none"
                      />
                  </div> 
                  <div className="flex-1 overflow-y-auto space-y-1.5 pb-1 hide-scrollbar">
                      {registeredUsersToShow.filter(u => u.username?.toLowerCase().includes(userSearchTerm.toLowerCase())).length === 0 ? (
                          <p className="text-center text-[10px] text-slate-400 font-bold py-2">គ្មានគណនីដែលត្រូវស្វែងរកទេ</p>
                      ) : (
                          registeredUsersToShow.filter(u => u.username?.toLowerCase().includes(userSearchTerm.toLowerCase())).map(u => {
                              const isOnline = (Date.now() - (u.lastActive || 0)) < 120000;
                              return (
                                <div key={u.id} className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-slate-200 shadow-sm">
                                    <div className="flex items-center gap-2">
                                        <div className="relative">
                                           <img src={u.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'} className="w-8 h-8 rounded-full border border-slate-200 object-cover" alt="av" />
                                           <div className={`absolute bottom-0 right-0 w-2 h-2 rounded-full border border-white ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
                                        </div>
                                        <div>
                                           <span className="font-bold text-[12px] text-[#0F2B5C] block">{safeStr(u.username)}</span>
                                           <span className="text-[9px] font-bold text-slate-400">{isOnline ? 'Online 🟢' : 'មិន Online ⚪'}</span>
                                        </div>
                                    </div>
                                    <button 
                                       onClick={() => !sentRequests[u.id] && handleConnectPrivateUser(u)} 
                                       className={`text-[10px] font-black px-3 py-1.5 rounded-lg active:scale-95 transition-all shadow-sm ${sentRequests[u.id] ? 'bg-slate-200 text-slate-500' : 'bg-[#0F2B5C] text-white'}`}
                                    >
                                       {sentRequests[u.id] ? 'បានផ្ញើសំណើរ' : 'សុំធ្វើមិត្ត'}
                                    </button>
                                </div>
                              );
                          })
                      )}
                  </div>
              </div>
           ) : (
             <>
               <div className="p-3.5 border-b border-slate-100 bg-slate-50 shrink-0 flex justify-between items-center">
                   <div>
                      <h1 className="text-[14px] font-black text-[#0F2B5C] flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-[#38BDF8]"/> ទំនាក់ទំនងឆាត</h1>
                      <p className="text-[11px] text-slate-500 font-bold mt-1 leading-relaxed">ជ្រើសរើសស្ថាប័ន ឬមិត្តភក្តិដែលអ្នកចង់ឆាតឯកជនជាមួយ។</p>
                   </div>
                   
                   <div className="flex flex-col gap-1.5 items-end">
                       <div className="flex gap-1.5 mt-1">
                           <button 
                              onClick={() => { setShowUserSearch(true); setLocalFilterActive(false); }} 
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-black bg-white border-slate-200 text-slate-600 transition-all active:scale-95"
                           >
                              <Plus className="w-3.5 h-3.5" /> Add មិត្ត
                           </button>
                           <button 
                              onClick={() => { setLocalFilterActive(!localFilterActive); setShowUserSearch(false); }} 
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-black transition-all ${localFilterActive ? 'bg-[#0F2B5C] border-[#0F2B5C] text-white' : 'bg-white border-slate-200 text-slate-600'}`}
                           >
                              <Radio className="w-3 h-3" /> ក្នុងមូលដ្ឋាន
                           </button>
                       </div>
                   </div>
               </div>

               {localFilterActive && (
                  <div className="bg-slate-50 p-3 border-b border-slate-200 grid grid-cols-3 gap-2 shrink-0 animate-in slide-in-from-top-2">
                      <div>
                         <label className="text-[10px] font-bold text-slate-500 block mb-0.5">ស្រុក</label>
                         <select value={selectedDistrict} onChange={e=>{ setSelectedDistrict(e.target.value); setSelectedCommune(''); setSelectedVillage(''); }} className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-[12px] font-bold outline-none">
                             <option value="">ទាំងអស់</option>
                             {availableDistricts.map(d => <option key={d} value={d}>{d}</option>)}
                         </select>
                      </div>
                      <div>
                         <label className="text-[10px] font-bold text-slate-500 block mb-0.5">ឃុំ</label>
                         <select value={selectedCommune} onChange={e=>{ setSelectedCommune(e.target.value); setSelectedVillage(''); }} disabled={!selectedDistrict} className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-[12px] font-bold outline-none disabled:opacity-50">
                             <option value="">ទាំងអស់</option>
                             {communeList.map(c => <option key={c} value={c}>{c}</option>)}
                         </select>
                      </div>
                      <div>
                         <label className="text-[10px] font-bold text-slate-500 block mb-0.5">ភូមិ</label>
                         <select value={selectedVillage} onChange={e=>setSelectedVillage(e.target.value)} disabled={!selectedCommune} className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-[12px] font-bold outline-none disabled:opacity-50">
                             <option value="">ទាំងអស់</option>
                             {villageList.map(v => <option key={v} value={v}>{v}</option>)}
                         </select>
                      </div>
                  </div>
               )}

               <div className="flex-1 overflow-y-auto p-3 hide-scrollbar bg-white">
                  {friendRequests.filter(req => !hiddenRequests[req.id]).length > 0 && !localFilterActive && !showUserSearch && (
                      <div className="mb-3">
                          <div className="text-slate-400 text-[10px] font-bold mb-2 pl-1 uppercase tracking-wider">សំណើរសុំធ្វើមិត្ត ({friendRequests.filter(req => !hiddenRequests[req.id]).length})</div>
                          {friendRequests.filter(req => !hiddenRequests[req.id]).map(req => (
                              <div key={req.id} className="flex items-center justify-between p-3 bg-sky-50 rounded-xl border border-sky-100 mb-2 shadow-sm">
                                  <div className="flex items-center gap-2.5">
                                      <img src={req.avatar} className="w-10 h-10 rounded-full border border-slate-200 object-cover" alt="av" />
                                      <div>
                                          <h3 className="font-black text-[13px] text-slate-800">{safeStr(req.label)}</h3>
                                          <p className="text-[10px] text-slate-500 font-bold">ចង់ក្លាយជាមិត្តរបស់អ្នក</p>
                                      </div>
                                  </div>
                                  <div className="flex gap-1.5">
                                      <button onClick={() => handleAcceptRequest(req)} className="px-3 py-1.5 bg-[#10b981] text-white rounded-lg text-[10px] font-black shadow-sm">ទទួល</button>
                                      <button onClick={() => handleDeclineRequest(req)} className="px-3 py-1.5 bg-rose-50 text-rose-600 border border-rose-100 rounded-lg text-[10px] font-black">អត់</button>
                                  </div>
                              </div>
                          ))}
                      </div>
                  )}

                  <div className="text-slate-400 text-[10px] font-bold mb-2 pl-1 uppercase tracking-wider">បញ្ជីទំនាក់ទំនង៖</div>
                  {filteredContacts.map((contact, i) => {
                      if (!contact) return null;
                      const isOnline = (usersList || []).some(u => u.id === contact.id && (Date.now() - (u.lastActive || 0)) < 120000);
                      
                      return (
                        <div key={contact.id || i} className="relative mb-2 overflow-hidden rounded-xl bg-rose-500 shadow-sm border border-slate-200 group">
                            
                            {/* Background Delete Button */}
                            {contact.isPrivate && (
                                <div className="absolute inset-y-0 right-0 w-[75px] flex items-center justify-center">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleRemoveFriend(contact); }}
                                        className="w-full h-full flex flex-col items-center justify-center text-white active:bg-rose-600 transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4 mb-1" />
                                        <span className="text-[10px] font-black">លុប</span>
                                    </button>
                                </div>
                            )}

                            {/* Foreground Swipable Row */}
                            <div 
                               onClick={() => {
                                   if (swipedContactId === contact.id) setSwipedContactId(null);
                                   else setActiveChatUser(contact);
                               }}
                               onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
                               onTouchMove={(e) => {
                                   if (!touchStartX.current || !contact.isPrivate) return;
                                   const diff = touchStartX.current - e.touches[0].clientX;
                                   if (diff > 40) setSwipedContactId(contact.id);      // អូសទៅឆ្វេង (Swipe Left)
                                   else if (diff < -30) setSwipedContactId(null);       // អូសមកស្តាំវិញ (Swipe Right)
                               }}
                               onTouchEnd={() => { touchStartX.current = null; }}
                               className={`relative flex items-center justify-between p-3 bg-white cursor-pointer transition-transform duration-300 w-full h-full border-r border-slate-200 ${swipedContactId === contact.id ? 'translate-x-[-75px]' : 'translate-x-0'}`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <div className="relative shrink-0">
                                       <img src={contact.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'} className="w-10 h-10 rounded-full border border-slate-200 object-cover bg-white" alt="av"/>
                                       <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border border-white ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
                                    </div>
                                    <div>
                                        <h3 className="font-black text-[13px] leading-tight text-slate-800">{safeStr(contact.label)}</h3>
                                        <div className="flex gap-1.5 items-center mt-1">
                                          <span className="text-[9px] text-white font-bold bg-[#0F2B5C] px-1.5 py-0.5 rounded shadow-sm">
                                              {contact.isPrivate ? 'មិត្តឯកជន' : 'ស្ថាប័ន'}
                                          </span>
                                          <span className="text-[9.5px] text-slate-400 font-bold">{isOnline ? 'Online' : 'offline'}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-7 h-7 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center border border-slate-200">
                                        <ArrowRight className="w-3.5 h-3.5"/>
                                    </div>
                                </div>
                            </div>
                        </div>
                      );
                  })}
               </div>
             </>
           )}
        </div>
     );
  }

  // Symmetric Bidirectional Chat Filter & Broadcast Support
  const filteredChats = (chats || []).filter(c => {
      if (!c) return false;
      
      // Strict string casting to prevent undefined type matching bugs
      const cid = String(c.userId);
      const ctarg = String(c.target);
      const mid = String(myChatId);
      const atarg = String(activeChatUser?.id);
      
      // Normal private chat (Matches exactly between User A and User B)
      if ((cid === mid && ctarg === atarg) || (cid === atarg && ctarg === mid)) return true;
      
      // Broadcast messages (If sent by Admin, and targeted to 'all', and I am looking at Admin's thread)
      if (c.target === 'all' && c.userId === 'admin_ramit_fixed_uid' && (activeChatUser?.id === 'admin_ramit_fixed_uid' || c.userId === myChatId)) return true;
      return false;
  });

  return (
    <div 
      className="flex flex-col flex-1 h-full min-h-0 bg-[#f1f5f9] md:bg-white md:rounded-xl md:border md:border-slate-200 overflow-hidden relative w-full font-khmer animate-in slide-in-from-right-5 duration-300 pb-0"
      onClick={()=>setShowAttachMenu(false)}
    >
      <ImageModal imageUrl={fullscreenImage} onClose={() => setFullscreenImage(null)} />

      {/* Action modal for message modification */}
      {selectedActionMsg && (
         <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-56 overflow-hidden border border-slate-200 select-none animate-in zoom-in-95 duration-200">
               {selectedActionMsg.msgType === 'text' && (
                 <>
                 <button onClick={() => {
                     navigator.clipboard.writeText(selectedActionMsg.text);
                     setSelectedActionMsg(null);
                     showToast('បានចម្លង (Copied)');
                 }} className="w-full text-left px-4 py-3 flex items-center gap-2.5 hover:bg-slate-50 border-b border-slate-100 text-[13px] font-bold text-slate-700 transition-colors">
                    <Copy className="w-4 h-4 text-slate-500" /> ចម្លងអត្ថបទ
                 </button>
                 <button onClick={() => startEditMessage(selectedActionMsg)} className="w-full text-left px-4 py-3 flex items-center gap-2.5 hover:bg-slate-50 border-b border-slate-100 text-[13px] font-bold text-slate-700 transition-colors">
                    <Edit3 className="w-4 h-4 text-sky-500" /> កែប្រែ (Edit)
                 </button>
                 </>
               )}
               <button onClick={() => deleteMessage(selectedActionMsg.id)} className="w-full text-left px-4 py-3 flex items-center gap-2.5 hover:bg-rose-50 text-[13px] font-bold text-rose-600 transition-colors">
                  <Trash2 className="w-4 h-4" /> លុបចោល (Delete)
               </button>
               <div className="bg-slate-50 p-1.5 flex justify-center border-t border-slate-100">
                  <button onClick={() => setSelectedActionMsg(null)} className="w-full py-2 text-[12px] font-bold text-slate-500 rounded-lg hover:bg-slate-200">បិទ</button>
               </div>
            </div>
         </div>
      )}

      <div className="chat-top-header p-2.5 border-b border-slate-200 bg-white flex items-center justify-between shrink-0 z-30 shadow-sm" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
        <div aria-hidden="true" className="ios-pwa-bar-fix md:hidden" />
        <div className="flex items-center gap-2.5">
           <button onClick={() => setActiveChatUser(null)} className="p-1.5 bg-slate-50 rounded-full border border-slate-200"><ArrowLeft className="w-4.5 h-4.5 text-slate-600"/></button>
           <div className="relative">
              <img src={activeChatUser.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'} className="w-8 h-8 rounded-full border border-slate-200 object-cover bg-white" alt="av"/>
              <div className="absolute bottom-0 right-0 w-2 h-2 rounded-full border border-white bg-emerald-500 animate-pulse"></div>
           </div>
           <div className="min-w-0">
               <h2 className="font-black text-[13.5px] text-slate-800 truncate">{safeStr(activeChatUser.label)}</h2>
               <p className="text-[10px] font-bold text-emerald-500 mt-0.5">Online • ឆ្លើយតបរហ័ស</p>
           </div>
        </div>
        
        <div className="flex items-center pr-1">
           <button 
              onClick={() => startRealCall && startRealCall(activeChatUser, false)}
              className="w-9 h-9 bg-[#38BDF8]/10 text-[#38BDF8] border border-[#38BDF8]/20 rounded-full flex items-center justify-center hover:bg-[#38BDF8]/20 transition-colors active:scale-95 shadow-sm"
              title="ខល (Voice Call)"
           >
              <Phone className="w-4.5 h-4.5 fill-current" />
           </button>
        </div>
      </div>

      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-3 space-y-3.5 telegram-bg hide-scrollbar scroll-smooth">
        {filteredChats.length === 0 ? (
          <div className="flex justify-center mt-4">
             <div className="text-center text-slate-500 py-2 px-4 text-[11px] font-bold bg-white/80 rounded-xl border border-slate-200 shadow-sm">
               ចាប់ផ្តើមការសន្ទនា...
             </div>
          </div>
        ) : (
          filteredChats.map(msg => {
            if (!msg) return null;
            const isMe = msg.userId === myChatId;
            
            let msgContent;
            if (msg.msgType === 'location') {
               msgContent = (
                  <div className="flex flex-col gap-2 p-0.5 text-slate-800 min-w-[200px]">
                     <LocationRouteMap senderCoords={msg.senderCoords} receiverCoords={gpsCoords} />
                     <a href={msg.mapUrl} target="_blank" rel="noreferrer" className="w-full text-center py-2 bg-[#0F2B5C] text-white text-[11px] font-bold rounded-lg block active:scale-95 transition-transform">🗺️ បើកផែនទី Google Maps</a>
                  </div>
               );
            } else if (msg.msgType === 'image') {
               msgContent = (
                  <img 
                     src={msg.imageUrl} 
                     alt="attached" 
                     className="max-w-[120px] rounded-lg shadow-sm cursor-pointer"
                     onClick={(e) => { e.stopPropagation(); setFullscreenImage(msg.imageUrl); }}
                  />
               );
            } else if (msg.msgType === 'audio') {
               msgContent = (
                  <TelegramVoiceBubble 
                    audioUrl={msg.audioUrl} 
                    durationSec={msg.durationSec || 10} 
                    durationStr={msg.duration || '0:10'} 
                    messageId={msg.id}
                    activeAudioId={activeAudioId}
                    setActiveAudioId={setActiveAudioId}
                    isMe={isMe}
                  />
               );
            } else {
               msgContent = <div className={`break-words text-[14px] leading-relaxed font-medium ${isMe ? 'text-white' : 'text-slate-800'}`}>{safeStr(msg.text)}</div>;
            }

            return (
              <div 
                 key={msg.id} 
                 className={`flex ${isMe ? 'justify-end' : 'justify-start'} relative animate-in fade-in`}
              >
                <div className={`flex max-w-[85%] flex-col gap-1 ${isMe ? 'items-end' : 'items-start'}`}>
                  {!isMe && <span className="text-[10px] font-black text-slate-500 ml-1.5 flex items-center bg-white/50 px-1.5 py-0.5 rounded-full">
                      {safeStr(msg.userName)}
                  </span>}
                  
                  <div className="flex items-end gap-1 relative">
                      <div 
                         className={`px-3 py-2.5 rounded-xl text-[14px] shadow-sm border relative cursor-pointer select-none transition-transform duration-200 active:scale-[0.98] ${
                            isMe 
                              ? 'bg-[#0F2B5C] border-[#0F2B5C] rounded-br-sm text-white' 
                              : 'bg-white text-slate-800 rounded-bl-sm border-slate-200'
                         }`}
                         onTouchStart={() => handlePressStart(msg)}
                         onTouchMove={() => handlePressEnd(msg)}
                         onTouchEnd={() => handlePressEnd(msg)}
                         onMouseDown={() => handlePressStart(msg)}
                         onMouseUp={() => handlePressEnd(msg)}
                         onMouseLeave={() => handlePressEnd(msg)}
                         onDoubleClick={(e) => {
                            e.preventDefault();
                            if (isAdmin || msg.userId === user?.uid) {
                               setSelectedActionMsg(msg);
                            }
                         }}
                      >
                         {msgContent}
                         {msg.target === 'all' && <div className="text-[9px] font-black text-amber-300 mb-1 flex items-center gap-1"><Megaphone className="w-3 h-3"/> ប្រកាសទូទៅ</div>}
                         <div className={`flex items-center justify-end gap-1 mt-1 opacity-80 text-[9px] font-bold self-end ${isMe ? 'text-sky-200' : 'text-slate-400'}`}>
                            {msg.edited && <span className="italic mr-1">edited</span>}
                            <span>{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            {isMe && msg.seen && <CheckCheck className="w-2.5 h-2.5 ml-0.5 text-sky-300" />}
                            {isMe && !msg.seen && <Check className="w-2.5 h-2.5 ml-0.5 text-slate-300" />}
                         </div>
                      </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="px-3 pt-3 bg-white border-t border-slate-200 shrink-0 z-30 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] m-0 relative w-full pb-safe" onClick={e=>e.stopPropagation()}>
        
        {editingMsg && (
           <div className="absolute bottom-[100%] left-0 right-0 z-40 bg-white p-3 border-t border-slate-200 shadow-md rounded-t-2xl animate-in slide-in-from-bottom-2">
              <div className="flex justify-between items-center mb-2">
                 <span className="text-[12px] font-black text-sky-500 flex items-center gap-1 bg-sky-50 px-2 py-0.5 rounded"><Edit3 className="w-3 h-3"/> កំពុងកែប្រែសារ</span>
                 <button onClick={() => {setEditingMsg(null); setEditInput('');}} className="p-1 bg-slate-100 rounded-full"><X className="w-3.5 h-3.5"/></button>
              </div>
              <div className="flex gap-2">
                 <input 
                    type="text" 
                    value={editInput} 
                    onChange={e => setEditInput(e.target.value)} 
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[15px] font-medium"
                    autoFocus
                 />
                 <button onClick={saveEditedMessage} className="bg-sky-500 hover:bg-sky-600 text-white rounded-xl px-3 py-2 text-[13px] font-black flex items-center gap-1">
                    <Check className="w-3.5 h-3.5"/> Save
                 </button>
              </div>
           </div>
        )}

        {showAttachMenu && (
           <div className="absolute bottom-[100%] mb-2 left-3 bg-white rounded-xl shadow-2xl border border-slate-200 p-1.5 flex flex-col w-40 animate-in slide-in-from-bottom-2">
              <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
              <button type="button" onClick={()=>fileInputRef.current?.click()} className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded-lg text-[12px] font-bold text-[#0F2B5C] text-left"><ImageSvgIcon className="text-[#38BDF8]"/> ផ្ញើររូបភាព</button>
              <button type="button" onClick={handleSendLocation} className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded-lg text-[12px] font-bold text-[#0F2B5C] text-left border-t border-slate-100"><MapPin className="w-4 h-4 text-rose-500"/> ផ្ញើទីតាំង (GPS)</button>
           </div>
        )}

        {recordingState !== 'idle' ? (
           <div className="w-full flex items-center justify-between bg-rose-50 border border-rose-200 rounded-xl py-2 px-3 relative overflow-hidden">
              <div className="absolute inset-0 bg-rose-100/50 animate-pulse pointer-events-none"></div>
              <div className="flex items-center gap-2 relative z-10">
                 <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping"></div>
                 <span className="text-[13px] font-black text-rose-600">
                   {`0:${recordDuration.toString().padStart(2, '0')}`}
                 </span>
              </div>

              <div className="flex items-end gap-[2px] h-[16px] px-2 flex-1 justify-center max-w-[120px] relative z-10">
                 {pulseWaves.map((h, i) => (
                    <div 
                      key={i} 
                      className="w-[2px] bg-rose-500 rounded-full transition-all duration-100" 
                      style={{ height: `${h * 0.6}px` }} 
                    />
                 ))}
              </div>
              
              <div className="relative z-10 text-[10px] font-bold text-rose-400 bg-white/80 px-2 py-1 rounded shadow-sm">
                 ប្រលែងដៃដើម្បីផ្ញើ 📤
              </div>
           </div>
        ) : (
           <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex items-end gap-2 w-full">
              <button type="button" onClick={(e)=>{ e.stopPropagation(); setShowAttachMenu(!showAttachMenu); }} className={`p-3 rounded-full transition active:scale-95 shrink-0 ${showAttachMenu ? 'bg-[#0F2B5C] text-white shadow-md' : 'text-slate-500 bg-slate-50 border border-slate-200 hover:bg-slate-100'}`}><Plus className="w-5 h-5"/></button>
              
              <div className="flex-1 bg-slate-50 border border-slate-200 rounded-xl flex items-center px-3">
                 <input 
                   type="text" 
                   value={msgText} 
                   onChange={(e) => setMsgText(e.target.value)} 
                   placeholder="សរសេរសារ..." 
                   className="w-full bg-transparent py-2.5 text-[16px] font-medium outline-none text-slate-800" 
                 />
              </div>
              
              {msgText.trim() ? (
                  <button type="submit" className="w-11 h-11 rounded-full btn-gradient flex items-center justify-center shrink-0 shadow-md">
                     <Send className="w-4.5 h-4.5 ml-0.5 text-white" />
                  </button>
              ) : (
                  <button 
                    type="button" 
                    onMouseDown={startRecordingService}
                    onTouchStart={startRecordingService}
                    onMouseUp={stopAndCleanRecorder}
                    onTouchEnd={stopAndCleanRecorder}
                    onMouseLeave={stopAndCleanRecorder} 
                    className="w-11 h-11 rounded-full bg-sky-50 text-[#38BDF8] border border-sky-100 flex items-center justify-center shrink-0 shadow-sm transition-transform active:scale-90 active:bg-[#38BDF8] active:text-white"
                  >
                     <Mic className="w-5 h-5" />
                  </button>
              )}
           </form>
        )}
      </div>
    </div>
  );
}

const AccountView = ({ user, profile, db, appId, showToast, setCurrentPage, isAdmin, setIsAdmin, setCurrentView, usersList = [], isSoundMuted, setIsSoundMuted }) => {

  const getPosOnce = async () => {
    const cached = readCachedGps();
    if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
      return { lat: Number(cached.lat), lng: Number(cached.lng), acc: cached.accuracy || null };
    }
    if (!navigator.geolocation) return null;
    try {
      const perm = await queryGpsPermission();
      if (perm !== 'granted') return null;
    } catch {
      return null;
    }
    return await new Promise(res => {
      navigator.geolocation.getCurrentPosition(
        p => {
          const coords = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
          saveCachedGps(coords);
          res({ lat: coords.lat, lng: coords.lng, acc: coords.accuracy });
        },
        () => res(null),
        { enableHighAccuracy: false, timeout: 4000, maximumAge: 60000 }
      );
    });
  };
  const currentAdminProfile = isAdmin ? (usersList.find(u => u.id === 'admin_ramit_fixed_uid') || { username: 'ADMIN-SUPPORT', avatar: profile?.avatar }) : null;
  const displayProfile = isAdmin ? currentAdminProfile : profile;

  const [pwdInput, setPwdInput] = useState('');
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [isLoginLoading, setIsLoginLoading] = useState(false);
  
  // FIXED: Ensure local state immediately picks up the stored username to avoid blank inputs
  const [localName, setLocalName] = useState(() => {
     if (isAdmin) return 'ADMIN-SUPPORT';
     if (displayProfile?.username) return displayProfile.username;
     if (user?.uid) return localStorage.getItem(`tp_username_${user.uid}`) || '';
     return '';
  });
  
  const [localBio, setLocalBio] = useState(displayProfile?.bio || '');
  
  // FIXED: Determine if we should show the edit field based on stored cache as well
  const [isEditingName, setIsEditingName] = useState(() => {
     if (isAdmin) return false;
     const currentName = displayProfile?.username || (user?.uid ? localStorage.getItem(`tp_username_${user.uid}`) : '');
     return !currentName || currentName === 'ភ្ញៀវ';
  });

  const [lockoutTime, setLockoutTime] = useState(Number(localStorage.getItem('admin_lockout')) || 0);
  const [attempts, setAttempts] = useState(Number(localStorage.getItem('admin_attempts')) || 0);

  // Sync state if profile changes remotely
  useEffect(() => {
     if (!isEditingName && !isAdmin) {
         setLocalName(displayProfile?.username || '');
         setLocalBio(displayProfile?.bio || '');
     }
  }, [displayProfile, isEditingName, isAdmin]);

  const toggleSound = () => {
    const newState = !isSoundMuted;
    if (setIsSoundMuted) setIsSoundMuted(newState);
    localStorage.setItem('tp_sound_muted', newState);
    if (!newState) {
      playPingSound();
      try {
        if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
          const permPromise = Notification.requestPermission(); if (permPromise && typeof permPromise.catch === "function") permPromise.catch(() => {});
        }
      } catch {}
    }
    showToast(newState ? 'បានបិទសំឡេង (Muted)' : 'បានបើកសំឡេង (Unmuted)');
  };

  useEffect(() => {
     if (lockoutTime > 0) {
        const interval = setInterval(() => {
           if (Date.now() > lockoutTime) {
               setLockoutTime(0);
               setAttempts(0);
               localStorage.removeItem('admin_lockout');
               localStorage.removeItem('admin_attempts');
           }
        }, 1000);
        return () => clearInterval(interval);
     }
  }, [lockoutTime]);

    const handleAdminLogin = async () => {
    if (Date.now() < lockoutTime) return showToast('គណនីរបស់អ្នកត្រូវបានផ្អាកបណ្តោះអាសន្ន។ សូមរង់ចាំ។', 'error', 5000);
    if (!pwdInput.trim()) return showToast('សូមបំពេញលេខសម្ងាត់', 'error');

    setIsLoginLoading(true);

    let isMatch = false;
    try {
      isMatch = await verifyAdminPassword(pwdInput.trim());
    } catch (e) {
      isMatch = false;
    }

    if (isMatch) {
      const existingAdmin = (usersList || []).find(u => u.id === 'admin_ramit_fixed_uid');
      const adminAvatar = existingAdmin?.avatar || profile?.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png';

      // ចូលទំព័រ Admin ភ្លាមៗ មិនរង់ចាំ Firebase
      setIsAdmin(true);
      localStorage.setItem('tp_admin_session', 'true');
      setLocalName('ADMIN-SUPPORT');
      setShowAdminLogin(false);
      setPwdInput('');
      setAttempts(0);
      localStorage.removeItem('admin_attempts');
      setIsLoginLoading(false);
      setCurrentView('admin');
      showToast('ចូលប្រើជាគណនី ADMIN ជោគជ័យ ✅');

      // បញ្ជូនទៅ Firebase នៅពីក្រោយ (គ្មាន await)
      if (db) {
        const attemptsUsed = attempts + 1;
        setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', 'admin_ramit_fixed_uid'), {
          username: 'ADMIN-SUPPORT',
          role: 'admin',
          avatar: adminAvatar,
          timestamp: Date.now(),
          lastActive: Date.now(),
          status: 'online',
          id: 'admin_ramit_fixed_uid'
        }, { merge: true }).catch(() => {});

        // Record every successful Admin login device (even on the 1st correct try) under Security Log -> Device Admin
        (async () => {
          try {
            const dev = getDetailedDeviceInfo(user?.uid);
            const [ip, pos] = await Promise.all([getClientIP(), getPosOnce()]);
            let storedName = '';
            try { storedName = user?.uid ? (localStorage.getItem(`tp_username_${user.uid}`) || '') : ''; } catch {}
            const localUserName = storedName || profile?.username || 'ភ្ញៀវ';
            await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'cyber_logs'), {
              entryKind: 'device_admin',
              type: attemptsUsed === 1 ? 'Admin login (1st try)' : `Admin login (attempt #${attemptsUsed})`,
              status: 'success',
              attemptsUsed,
              username: localUserName,
              userId: user?.uid || dev.deviceId,
              ip,
              coords: pos ? { lat: pos.lat, lng: pos.lng } : null,
              device: dev.deviceName,
              deviceId: dev.deviceId,
              deviceName: dev.deviceName,
              model: dev.model,
              os: dev.os,
              browser: dev.browser,
              deviceType: dev.deviceType,
              isPWA: dev.isPWA,
              screen: dev.screen,
              platform: dev.platform,
              language: dev.language,
              timezone: dev.timezone,
              cores: dev.cores,
              userAgent: dev.userAgent,
              timestamp: Date.now()
            });
          } catch {}
        })();
      }
      return;
    }

    // ករណីលេខសម្ងាត់ខុស
    const newAttempts = attempts + 1;
    setAttempts(newAttempts);
    localStorage.setItem('admin_attempts', newAttempts);
    setPwdInput('');
    setIsLoginLoading(false);

    if (db) {
      (async () => {
        const [ip, pos] = await Promise.all([getClientIP(), getPosOnce()]);
        addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'cyber_logs'), {
          type: 'Unauthorized security breach attempt to admin panel',
          username: profile?.username || 'Anonymous Password Entry',
          ip: ip,
          coords: pos ? { lat: pos.lat, lng: pos.lng } : null,
          device: getDeviceInfo(),
          timestamp: Date.now()
        }).catch(() => {});
      })();
    }

    if (newAttempts >= 3) {
      const newLockout = Date.now() + 15 * 60 * 1000;
      setLockoutTime(newLockout);
      localStorage.setItem('admin_lockout', newLockout);
      showToast('⚠️ អ្នកកំពុងព្យាយាមធ្វើសកម្មភាពព្យាបាទ! Admin កំពុងតាមដានអ្នក!!', 'error', 8000);
    } else {
      showToast(`លេខសម្ងាត់មិនត្រឹមត្រូវ (${newAttempts}/3)`, 'error');
    }
  };
  const handleSaveName = async () => {
      if (isAdmin) return showToast('មិនអាចប្តូរឈ្មោះ ADMIN បានទេ', 'error');
      
      const trimmedName = localName.trim();
      if(!trimmedName || trimmedName === 'ភ្ញៀវ') return showToast('ឈ្មោះមិនអាចទទេ ឬដាក់ថាភ្ញៀវទេ', 'error');
      
      // Stop regular users from taking the reserved name "ADMIN"
      if (trimmedName.toUpperCase() === 'ADMIN' && !isAdmin) {
         setLocalName(profile?.username || '');
         return showToast('ហាមឃាត់! ឈ្មោះ "ADMIN" ត្រូវបានរក្សាទុកសម្រាប់អភិបាលប្រព័ន្ធតែប៉ុណ្ណោះ។', 'error');
      }

      // FIXED: Hard save to localStorage immediately to prevent reload bugs
      localStorage.removeItem('tp_is_guest');
      localStorage.setItem(`tp_username_${user?.uid}`, trimmedName);
      
      // Force UI to hide the input box
      setIsEditingName(false);

      if (db && user) {
         try {
             await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', user.uid), {
                username: trimmedName,
                bio: localBio.trim(),
                uid: user.uid,
                avatar: profile?.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
                timestamp: Date.now(),
                lastActive: Date.now(),
                status: 'online',
                role: isAdmin ? 'admin' : 'user'
             }, { merge: true });
             showToast('រក្សាទុកឈ្មោះនិង Bio បានជោគជ័យ ✅');
         } catch(err) {
             showToast('បញ្ហាក្នុងការរក្សាទុកទិន្នន័យទៅកាន់ Server: ' + err.message, 'error');
         }
      }
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = async () => {
       const img = new Image();
       img.onload = async () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const max = 400; // Optimize profile picture size automatically
          if (width > height && width > max) { height *= max / width; width = max; }
          else if (height > max) { width *= max / height; height = max; }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const b64 = canvas.toDataURL('image/jpeg', 0.8);

          if (db) {
             const targetId = isAdmin ? 'admin_ramit_fixed_uid' : user.uid;
             try {
                 await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', targetId), {
                    avatar: b64
                 }, { merge: true });
                 showToast('បានប្តូររូបភាព Profile និងរក្សាទុកចូល Database ជោគជ័យ ✅');
             } catch(err) {
                 showToast('មិនអាចរក្សាទុករូបភាពបានទេ: ' + err.message, 'error');
             }
          }
       };
       img.src = r.result;
    };
    r.readAsDataURL(file);
  };

  return (
    <div className="max-w-xl mx-auto space-y-3 pt-1 flex-1 w-full font-khmer">
      <div className="flex items-center gap-1 px-1 border-l-4 border-[#0F2B5C] pl-2 mb-3">
         <h1 className="text-[14.5px] font-black text-[#0F2B5C]">គណនី</h1>
      </div>

      <div className="bg-white p-4 rounded-xl flex flex-col items-center shadow-sm border border-slate-200 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-12 bg-slate-50 border-b border-slate-100"></div>
        <div className="w-16 h-16 rounded-full bg-white mb-3 overflow-hidden border-2 border-white shadow-md relative group z-10">
             <img src={displayProfile?.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'} className="w-full h-full object-cover bg-slate-100" alt="av"/>
             <label className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                <Camera className="w-5 h-5 text-white"/>
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
             </label>
        </div>
        <div className="w-full relative z-10">
           <label className="text-[11px] font-bold text-slate-400 mb-1.5 block text-center uppercase tracking-widest">ឈ្មោះអ្នកប្រើប្រាស់ឧបករណ៍នេះ</label>
           {isEditingName && !isAdmin ? (
               <div className="flex flex-col gap-2">
                   <input type="text" value={localName} onChange={e => setLocalName(e.target.value)} className="w-full bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl text-[14px] font-bold outline-none text-center" placeholder="កំណត់ឈ្មោះរបស់អ្នក..."/>
                   <textarea value={localBio} onChange={e => setLocalBio(e.target.value)} className="w-full bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl text-[13px] font-medium outline-none h-20 resize-none text-center" placeholder="ការពិពណ៌នាអំពីខ្លួនអ្នក (ឧ. ទីតាំង, @telegram, លីង...)"></textarea>
                   <button onClick={handleSaveName} className="btn-gradient py-2.5 rounded-xl text-[13px] font-black shadow-sm">រក្សាទុក</button>
               </div>
           ) : (
               <div className="flex flex-col gap-2 w-full">
                   <div className="flex justify-between items-center bg-slate-50 border border-slate-200 px-4 py-3 rounded-xl w-full">
                       <span className="text-[14.5px] font-black text-[#0F2B5C]">{safeStr(displayProfile?.username)}</span>
                       {!isAdmin && <button onClick={() => setIsEditingName(true)} className="text-slate-600 bg-white border border-slate-200 font-bold px-3 py-1.5 rounded-lg text-[11px] flex items-center gap-1 shadow-sm"><Edit3 className="w-3.5 h-3.5"/> កែប្រែ</button>}
                   </div>
                   {!isAdmin && displayProfile?.bio && (
                       <div className="bg-slate-50 border border-slate-200 px-4 py-3 rounded-xl w-full">
                           <p className="text-[12.5px] text-slate-600 font-medium whitespace-pre-wrap text-center">{safeStr(displayProfile.bio)}</p>
                       </div>
                   )}
               </div>
           )}
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-3">
         <h2 className="text-[13px] font-black flex items-center gap-1.5 text-[#0F2B5C] border-b border-slate-100 pb-2">
            <Settings className="w-4.5 h-4.5 text-slate-400"/> ការកំណត់
         </h2>
         
         <div className="pt-1 space-y-3">
            <button onClick={() => setShowAdminLogin(true)} className="w-full bg-slate-50/50 hover:bg-slate-100/55 text-[#0F2B5C] py-3 rounded-xl font-black flex items-center justify-center gap-2 text-[12.5px] transition active:scale-95 shadow-sm border border-slate-200/50">
               <ShieldAlert className="w-4.5 h-4.5 text-[#0F2B5C] animate-pulse"/> Admin Portal របស់ប្រព័ន្ធ
            </button>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex justify-between items-center">
               <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 flex items-center justify-center rounded-full ${isSoundMuted ? 'bg-rose-100 text-rose-500' : 'bg-emerald-100 text-emerald-500'}`}>
                     {isSoundMuted ? <VolumeX className="w-4 h-4"/> : <Volume2 className="w-4 h-4"/>}
                  </div>
                  <div>
                     <h4 className="font-bold text-[12px] text-slate-800">សំឡេងជូនដំណឹង (Ping Sound)</h4>
                     <p className="text-[10px] text-slate-500 font-medium">បើក ឬបិទសំឡេងរោទ៍ពេលមានសារថ្មីចូល</p>
                  </div>
               </div>
               <label className="relative flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only toggle-checkbox" checked={!isSoundMuted} onChange={toggleSound} />
                  <div className={`w-10 h-6 rounded-full transition-colors duration-300 toggle-label ${!isSoundMuted ? 'bg-[#10b981]' : 'bg-slate-300'}`}></div>
                  <div className={`dot absolute left-0.5 top-0.5 bg-white w-5 h-5 rounded-full transition-transform duration-300 ${!isSoundMuted ? 'translate-x-4' : 'translate-x-0'}`}></div>
               </label>
            </div>
         </div>
      </div>

      {showAdminLogin && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 animate-in fade-in bg-slate-900/60">
           <form
             onSubmit={(e) => {
               e.preventDefault();
               if (!isLoginLoading && lockoutTime <= 0) handleAdminLogin();
             }}
             className="relative w-full max-w-sm mx-auto bg-white rounded-2xl p-6 shadow-2xl border border-slate-100 text-center animate-in zoom-in-95"
           >
              <div className="w-12 h-12 bg-gradient-to-tr from-[#0F2B5C] to-slate-900 text-white rounded-xl flex items-center justify-center mx-auto mb-4">
                 <ShieldCheck className="w-6 h-6 text-[#38BDF8]"/>
              </div>
              
              <h3 className="text-[14px] font-black mb-1 text-[#0F2B5C] uppercase">បញ្ជាក់សិទ្ធិជាអភិបាល</h3>
              <p className="text-[11.5px] text-slate-400 mb-4 font-medium">សូមបញ្ចូលលេខសម្ងាត់ Admin</p>
              
              <div className="mb-4">
                 <input 
                   type="password" 
                   autoFocus
                   value={pwdInput} 
                   onChange={e=>setPwdInput(e.target.value)} 
                   onKeyDown={(e) => {
                     if (e.key === 'Enter' && !isLoginLoading && lockoutTime <= 0) {
                       e.preventDefault();
                       handleAdminLogin();
                     }
                   }}
                   placeholder="លេខសម្ងាត់..." 
                   disabled={lockoutTime > 0}
                   className="w-full bg-slate-50 px-3 py-3 rounded-xl outline-none font-bold border border-slate-200 text-[14px] text-slate-800 disabled:opacity-50 text-center"
                 />
              </div>
              
              <div className="flex gap-2">
                <button type="button" onClick={() => { setShowAdminLogin(false); setPwdInput(''); }} className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl font-bold text-[11px] border border-slate-200">បោះបង់</button>
                <button type="submit" disabled={isLoginLoading || lockoutTime > 0} className="flex-1 btn-gradient py-3 rounded-xl font-bold text-[11px] flex items-center justify-center disabled:opacity-70">
                   {isLoginLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (lockoutTime > 0 ? 'ផ្អាក...' : 'ចូលគណនី')}
                </button>
              </div>
           </form>
        </div>
      )}
    </div>
  );
};

const GMAPS_KEY = "AIzaSyCYPYMqUNC3FYAuDoTBiJtCCzjZtQd7oCg";

const HACKER_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#020a05' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#22c55e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#000000' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#03140a' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#0f3d1f' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#14532d' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
];

let _gmapsAuthFailed = false;
const _gmapsAuthListeners = new Set();
if (typeof window !== 'undefined') {
  const prevAuthFail = window.gm_authFailure;
  window.gm_authFailure = () => {
    _gmapsAuthFailed = true;
    _gmapsAuthListeners.forEach(fn => { try { fn(); } catch {} });
    if (typeof prevAuthFail === 'function') prevAuthFail();
  };
}

const loadGoogleMaps = () => new Promise((resolve, reject) => {
  if (_gmapsAuthFailed) return reject(new Error('gm_authFailure'));
  if (window.google && window.google.maps) return resolve(window.google.maps);
  let settled = false;
  const finishErr = (err) => {
    if (!settled) { settled = true; clearTimeout(timer); reject(err || new Error('gmaps_failed')); }
  };
  const finishOk = () => {
    if (settled) return;
    if (_gmapsAuthFailed || !(window.google && window.google.maps)) return finishErr(new Error('gmaps_unavailable'));
    settled = true; clearTimeout(timer); resolve(window.google.maps);
  };
  const timer = setTimeout(() => finishErr(new Error('gmaps_timeout')), 8000);
  const existing = document.getElementById('gmaps-script');
  if (existing) {
    existing.addEventListener('load', finishOk, { once: true });
    existing.addEventListener('error', finishErr, { once: true });
    return;
  }
  const s = document.createElement('script');
  s.id = 'gmaps-script';
  s.src = `https://maps.googleapis.com/maps/api/js?key=${GMAPS_KEY}`;
  s.async = true;
  s.onload = finishOk;
  s.onerror = finishErr;
  document.head.appendChild(s);
});

const loadLeafletMaps = () => new Promise((resolve, reject) => {
  if (window.L) return resolve(window.L);
  if (!document.getElementById('leaflet-css-shared')) {
    const link = document.createElement('link');
    link.id = 'leaflet-css-shared';
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);
  }
  let settled = false;
  const finishErr = (err) => { if (!settled) { settled = true; clearTimeout(timer); reject(err || new Error('leaflet_failed')); } };
  const finishOk = () => { if (!settled) { settled = true; clearTimeout(timer); window.L ? resolve(window.L) : reject(new Error('leaflet_missing')); } };
  const timer = setTimeout(() => finishErr(new Error('leaflet_timeout')), 8000);
  const existing = document.getElementById('leaflet-js-shared');
  if (existing) {
    existing.addEventListener('load', finishOk, { once: true });
    existing.addEventListener('error', finishErr, { once: true });
    return;
  }
  const s = document.createElement('script');
  s.id = 'leaflet-js-shared';
  s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  s.async = true;
  s.onload = finishOk;
  s.onerror = finishErr;
  document.head.appendChild(s);
});

const escMapHtml = (v) => safeStr(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const AdminLiveTrackerMap = ({ usersList }) => {
  const mapDivRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const markerDataRef = useRef({});
  const geoCacheRef = useRef({});
  const fittedRef = useRef(false);
  const geocoderRef = useRef(null);
  const [engine, setEngine] = useState('loading'); // 'loading' | 'google' | 'leaflet' | 'error'
  const [mapReady, setMapReady] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const openUserIdRef = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const realUsers = useMemo(
    () => (usersList || []).filter(u => u && u.id !== 'admin_ramit_fixed_uid' && u.username && u.username !== 'ភ្ញៀវ'),
    [usersList]
  );

  const located = useMemo(() => {
    const items = [];
    realUsers.forEach(u => {
      const lat = Number(u.lastLocation?.lat);
      const lng = Number(u.lastLocation?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return;
      if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
      const updatedAt = Number(u.lastLocation?.updatedAt || u.lastLocation?.timestamp || u.lastActive || 0);
      const accuracy = Number.isFinite(Number(u.lastLocation?.accuracy)) ? Math.round(Number(u.lastLocation.accuracy)) : null;
      const online = (nowTick - (u.lastActive || updatedAt || 0)) < 120000;
      items.push({ user: u, pos: { lat, lng }, updatedAt, accuracy, online });
    });
    items.sort((a, b) => (b.online - a.online) || (b.updatedAt - a.updatedAt));
    return items;
  }, [realUsers, nowTick]);

  const onlineCount = realUsers.filter(u => (nowTick - (u.lastActive || 0)) < 120000).length;

  // Choose map engine (Google Maps with automatic fallback to Leaflet/OpenStreetMap on auth/network failure)
  useEffect(() => {
    let cancelled = false;
    const switchToLeaflet = () => {
      if (cancelled) return;
      if (mapRef.current && typeof mapRef.current.remove === 'function') {
        try { mapRef.current.remove(); } catch {}
      }
      mapRef.current = null;
      markersRef.current = {};
      fittedRef.current = false;
      setMapReady(false);
      loadLeafletMaps()
        .then(() => { if (!cancelled) setEngine('leaflet'); })
        .catch(() => { if (!cancelled) setEngine('error'); });
    };

    _gmapsAuthListeners.add(switchToLeaflet);
    loadGoogleMaps()
      .then(() => { if (!cancelled && !_gmapsAuthFailed) setEngine('google'); })
      .catch(switchToLeaflet);

    return () => {
      cancelled = true;
      _gmapsAuthListeners.delete(switchToLeaflet);
    };
  }, []);

  // Initialize map instance for the active engine
  useEffect(() => {
    if ((engine !== 'google' && engine !== 'leaflet') || !mapDivRef.current) return;
    let cancelled = false;
    setMapReady(false);
    markersRef.current = {};
    fittedRef.current = false;

    if (engine === 'google' && window.google?.maps) {
      const maps = window.google.maps;
      mapRef.current = new maps.Map(mapDivRef.current, {
        center: { lat: 12.95, lng: 102.9 },
        zoom: 9,
        styles: HACKER_STYLE,
        disableDefaultUI: true,
        zoomControl: true,
        backgroundColor: '#020a05',
      });
      geocoderRef.current = new maps.Geocoder();
      setMapReady(true);
    } else if (engine === 'leaflet' && window.L) {
      const L = window.L;
      const map = L.map(mapDivRef.current, { zoomControl: true, attributionControl: false }).setView([12.95, 102.9], 9);
      const darkTiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 19, subdomains: 'abcd' }).addTo(map);
      let fellBack = false;
      darkTiles.on('tileerror', () => {
        if (fellBack || cancelled) return;
        fellBack = true;
        try {
          map.removeLayer(darkTiles);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
        } catch {}
      });
      mapRef.current = map;
      setMapReady(true);
      setTimeout(() => { try { if (!cancelled) map.invalidateSize(); } catch {} }, 180);
    }

    return () => {
      cancelled = true;
      if (engine === 'leaflet' && mapRef.current && typeof mapRef.current.remove === 'function') {
        try { mapRef.current.remove(); } catch {}
      }
      mapRef.current = null;
      markersRef.current = {};
    };
  }, [engine]);

  const buildPopupHtml = (entry, placeText) => {
    const { user: u, pos, accuracy, updatedAt, online } = entry;
    const timeStr = updatedAt ? `${new Date(updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} • ${new Date(updatedAt).toLocaleDateString()}` : '-';
    const accStr = accuracy !== null ? ` • ±${accuracy}m` : '';
    const mapHref = `https://www.google.com/maps?q=${encodeURIComponent(`${pos.lat},${pos.lng}`)}`;
    return `<div style="font-family:monospace;color:#052e16;font-size:11.5px;line-height:1.45;min-width:170px">
      <div style="font-weight:900;font-size:12.5px;margin-bottom:2px">${online ? '🟢' : '⚪'} ${escMapHtml(u.username)}</div>
      ${placeText ? `<div style="color:#14532d;margin-bottom:2px">${escMapHtml(placeText)}</div>` : ''}
      <div style="color:#166534">${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}${escMapHtml(accStr)}</div>
      <div style="color:#475569;font-size:10px;margin-top:2px">${escMapHtml(timeStr)}</div>
      <a href="${mapHref}" target="_blank" rel="noreferrer" style="display:inline-block;margin-top:5px;padding:3px 8px;background:#16a34a;color:#fff;border-radius:6px;text-decoration:none;font-weight:700;font-size:10px">Google Maps ↗</a>
    </div>`;
  };

  const openEntryPopup = (id) => {
    openUserIdRef.current = id;
    const entry = markerDataRef.current[id];
    const m = markersRef.current[id];
    const map = mapRef.current;
    if (!entry || !m || !map) return;

    if (engine === 'google' && window.google?.maps) {
      const maps = window.google.maps;
      const info = markersRef.current.__info || (markersRef.current.__info = new maps.InfoWindow());
      const key = `${entry.pos.lat.toFixed(3)},${entry.pos.lng.toFixed(3)}`;
      const show = (place) => {
        const latest = markerDataRef.current[id] || entry;
        info.setContent(buildPopupHtml(latest, place));
        info.open(map, m);
      };
      if (geoCacheRef.current[key]) return show(geoCacheRef.current[key]);
      show('');
      if (geocoderRef.current) {
        geocoderRef.current.geocode({ location: entry.pos }, (res, status) => {
          const place = status === 'OK' && res && res[0] ? res[0].formatted_address : '';
          if (place) {
            geoCacheRef.current[key] = place;
            show(place);
          }
        });
      }
    } else if (engine === 'leaflet') {
      m.bindPopup(buildPopupHtml(entry, '')).openPopup();
    }
  };

  const fitAllMarkers = () => {
    const map = mapRef.current;
    if (!map || located.length === 0) return;
    if (engine === 'google' && window.google?.maps) {
      if (located.length === 1) {
        map.panTo(located[0].pos);
        map.setZoom(15);
        return;
      }
      const b = new window.google.maps.LatLngBounds();
      located.forEach(item => b.extend(item.pos));
      map.fitBounds(b, 60);
    } else if (engine === 'leaflet' && window.L) {
      if (located.length === 1) {
        map.setView([located[0].pos.lat, located[0].pos.lng], 15);
        return;
      }
      const bounds = window.L.latLngBounds(located.map(item => [item.pos.lat, item.pos.lng]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
    }
  };

  const focusUser = (id) => {
    const entry = markerDataRef.current[id];
    const map = mapRef.current;
    if (!entry || !map) return;
    const target = entry.displayPos || entry.pos;
    if (engine === 'google') {
      map.panTo(target);
      if ((map.getZoom() || 0) < 15) map.setZoom(16);
    } else if (engine === 'leaflet') {
      map.setView([target.lat, target.lng], Math.max(map.getZoom() || 0, 16), { animate: true });
    }
    openEntryPopup(id);
  };

  // Sync markers whenever live located users change (with dynamic ref lookup to prevent stale closures)
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;
    const seen = new Set();

    if (located.length === 0) {
      fittedRef.current = false;
    }

    // Apply tiny display-only spiral offset when multiple users share identical coordinates
    const coordCounts = {};
    located.forEach(item => {
      const uid = item.user.id;
      seen.add(uid);
      const bucket = `${Math.round(item.pos.lat * 100000)},${Math.round(item.pos.lng * 100000)}`;
      const idx = coordCounts[bucket] || 0;
      coordCounts[bucket] = idx + 1;
      let displayPos = item.pos;
      if (idx > 0) {
        const angle = idx * 2.39996;
        const radius = 0.00008 * Math.sqrt(idx);
        displayPos = { lat: item.pos.lat + Math.sin(angle) * radius, lng: item.pos.lng + Math.cos(angle) * radius };
      }
      const enriched = { ...item, displayPos };
      markerDataRef.current[uid] = enriched;

      let m = markersRef.current[uid];
      if (engine === 'google' && window.google?.maps) {
        const maps = window.google.maps;
        const icon = {
          path: maps.SymbolPath.CIRCLE,
          scale: item.online ? 8 : 6.5,
          fillColor: item.online ? '#22c55e' : '#166534',
          fillOpacity: 1,
          strokeColor: '#bbf7d0',
          strokeWeight: 1.8,
        };
        if (!m) {
          m = new maps.Marker({ position: displayPos, map, icon, title: safeStr(item.user.username) });
          m.addListener('click', () => openEntryPopup(uid));
          markersRef.current[uid] = m;
        } else {
          m.setPosition(displayPos);
          m.setIcon(icon);
          m.setTitle(safeStr(item.user.username));
        }
      } else if (engine === 'leaflet' && window.L) {
        const L = window.L;
        const style = {
          radius: item.online ? 8 : 6.5,
          fillColor: item.online ? '#22c55e' : '#166534',
          color: '#bbf7d0',
          weight: 2,
          fillOpacity: 0.95,
        };
        if (!m) {
          m = L.circleMarker([displayPos.lat, displayPos.lng], style).addTo(map);
          m.bindTooltip(safeStr(item.user.username), { direction: 'top', offset: [0, -6] });
          m.on('click', () => openEntryPopup(uid));
          markersRef.current[uid] = m;
        } else {
          m.setLatLng([displayPos.lat, displayPos.lng]);
          m.setStyle(style);
        }
      }
    });

    Object.keys(markersRef.current).forEach(id => {
      if (id !== '__info' && !seen.has(id)) {
        const old = markersRef.current[id];
        if (engine === 'google') old.setMap(null);
        else if (engine === 'leaflet') old.remove();
        delete markersRef.current[id];
        delete markerDataRef.current[id];
      }
    });

    if (openUserIdRef.current && markerDataRef.current[openUserIdRef.current] && markersRef.current[openUserIdRef.current]) {
      const openEntry = markerDataRef.current[openUserIdRef.current];
      const openMarker = markersRef.current[openUserIdRef.current];
      if (engine === 'google' && markersRef.current.__info) {
        const key = `${openEntry.pos.lat.toFixed(3)},${openEntry.pos.lng.toFixed(3)}`;
        markersRef.current.__info.setContent(buildPopupHtml(openEntry, geoCacheRef.current[key] || ''));
      } else if (engine === 'leaflet' && openMarker.isPopupOpen && openMarker.isPopupOpen()) {
        openMarker.setPopupContent(buildPopupHtml(openEntry, ''));
      }
    }

    if (!fittedRef.current && located.length > 0) {
      fitAllMarkers();
      fittedRef.current = true;
    }
  }, [located, mapReady, engine]);

  return (
    <div className="w-full space-y-3 font-mono">
      <div className="grid grid-cols-3 gap-2 text-center">
        {[['អ្នកប្រើសរុប', realUsers.length], ['មានទីតាំង', located.length], ['Online', onlineCount]].map(([label, n]) => (
          <div key={label} className="bg-black border border-green-700/60 rounded-lg py-2">
            <div className="text-green-500 text-[10px] font-khmer">{label}</div>
            <div className="text-green-400 text-xl font-black">{n}</div>
          </div>
        ))}
      </div>

      {located.length > 0 && (engine === 'google' || engine === 'leaflet') && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={fitAllMarkers}
            className="px-3 py-1.5 rounded-lg bg-black hover:bg-green-950 text-green-400 border border-green-700/70 text-[11px] font-khmer font-bold flex items-center gap-1.5 active:scale-95 transition"
          >
            <MapPin className="w-3.5 h-3.5" /> ផ្តោតទាំងអស់
          </button>
        </div>
      )}

      {engine === 'error' ? (
        <div className="h-[52vh] flex items-center justify-center bg-black border border-green-800 rounded-xl text-green-500 text-[12px] font-khmer p-4 text-center">
          មិនអាចផ្ទុកផែនទីបានទេ។ សូមពិនិត្យការតភ្ជាប់អ៊ីនធឺណិត ហើយព្យាយាមម្តងទៀត។
        </div>
      ) : (
        <div key={engine} ref={mapDivRef} className="w-full h-[55vh] min-h-[360px] rounded-xl overflow-hidden border border-green-800 bg-black relative z-0" />
      )}

      <div className="bg-black border border-green-800/80 rounded-xl p-2.5 space-y-1.5">
        <div className="text-[11px] font-khmer font-bold text-green-400 px-1 flex items-center justify-between">
          <span>បញ្ជីទីតាំងអ្នកប្រើប្រាស់ ({located.length})</span>
        </div>
        {located.length === 0 ? (
          <p className="text-center py-4 text-[11px] font-khmer text-green-700">មិនទាន់មានអ្នកប្រើប្រាស់អនុញ្ញាតទីតាំង GPS នៅឡើយទេ</p>
        ) : (
          <div className="max-h-[210px] overflow-y-auto space-y-1.5 pr-1 hide-scrollbar">
            {located.map(item => (
              <div
                key={item.user.id}
                onClick={() => focusUser(item.user.id)}
                className="flex items-center justify-between gap-2 p-2 rounded-lg bg-green-950/30 hover:bg-green-950/60 border border-green-900/60 cursor-pointer transition"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${item.online ? 'bg-green-400 animate-pulse' : 'bg-green-800'}`} />
                    <span className="text-[12px] font-bold text-green-200 truncate font-khmer">{safeStr(item.user.username)}</span>
                    {item.accuracy !== null && (
                      <span className="text-[9.5px] text-green-500 shrink-0">±{item.accuracy}m</span>
                    )}
                  </div>
                  <div className="text-[9.5px] text-green-600 mt-0.5 truncate">
                    {item.pos.lat.toFixed(5)}, {item.pos.lng.toFixed(5)}
                    {item.updatedAt ? ` • ${new Date(item.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : ''}
                  </div>
                </div>
                <a
                  href={`https://www.google.com/maps?q=${encodeURIComponent(`${item.pos.lat},${item.pos.lng}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="shrink-0 px-2 py-1 rounded-md bg-green-700/30 hover:bg-green-700/50 text-green-300 border border-green-700/60 text-[10px] font-khmer font-bold flex items-center gap-1"
                >
                  <MapPin className="w-3 h-3" /> Maps
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const ReportEditor = ({ db, appId, authReady = true, showToast }) => {
  const khmerMonths = ['មករា','កុម្ភៈ','មីនា','មេសា','ឧសភា','មិថុនា','កក្កដា','សីហា','កញ្ញា','តុលា','វិច្ឆិកា','ធ្នូ'];
  const DEFAULTS = { 5: 5, 6: 50, 7: 203, 8: 802, 9: 12 };
  const year = new Date().getFullYear();
  const [stats, setStats] = useState({});
  const [regBase, setRegBase] = useState('1093');
  const [months, setMonths] = useState({});
  const [hidden, setHidden] = useState(false);
  const [decValue, setDecValue] = useState('0');
  const [decDirty, setDecDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!db || !authReady) return;
    const u1 = onSnapshot(doc(db, 'artifacts', appId, 'public', 'stats'), s => { if (s.exists()) setStats(s.data()); }, () => {});
    const u2 = onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'report_adjust'), s => {
      if (s.exists()) {
        const d = s.data();
        if (d.registeredBase !== undefined && d.registeredBase !== null) setRegBase(String(d.registeredBase));
        setMonths(d.months || {});
        setHidden(!!d.tableHidden);
      }
    }, () => {});
    return () => { u1(); u2(); };
  }, [db, appId, authReady]);

  useEffect(() => {
    if (!decDirty) {
      const b11 = (months[11] !== undefined && months[11] !== '') ? Number(months[11]) : 0;
      const l11 = Number(stats?.monthly?.[`${year}-12`] || 0);
      setDecValue(String(Math.max(0, b11 + l11)));
    }
  }, [stats, months, decDirty, year]);

  const liveOf = (i) => stats?.monthly?.[`${year}-${String(i + 1).padStart(2, '0')}`] || 0;
  const liveOfKey = (y, mIdx) => stats?.monthly?.[`${y}-${String(mIdx + 1).padStart(2, '0')}`] || 0;
  const baseOf = (i) => (months[i] !== undefined && months[i] !== '') ? Number(months[i]) : (DEFAULTS[i] || 0);
  const historicalLiveTotal = liveOfKey(2026, 9) + liveOfKey(2026, 10);
  const registeredNewCount = Number(stats?.registeredNewCount || 0);
  const liveCountForReg = historicalLiveTotal + registeredNewCount;
  const registeredTotal = Number(regBase || 0) + liveCountForReg;
  const guestSkipCount = Number(stats?.guestSkipCount || 0);
  const juneToNovUsers = [5, 6, 7, 8, 9, 10].reduce((s, idx) => s + baseOf(idx) + liveOfKey(2026, idx), 0);
  const baseSkipUsers = Math.max(0, juneToNovUsers - (Number(regBase || 0) + historicalLiveTotal));
  const currentDecShown = Math.max(0, baseOf(11) + liveOf(11));
  const parsedDecPreview = Math.max(0, Math.round(Number(decValue === '' ? 0 : decValue) || 0));
  const previewDecShown = decDirty ? parsedDecPreview : currentDecShown;
  const decDelta = previewDecShown - currentDecShown;
  const previewSkipTotal = Math.max(0, baseSkipUsers + guestSkipCount + decDelta);
  const previewAllTotal = registeredTotal + previewSkipTotal;

  const toggleHidden = async () => {
    const next = !hidden;
    setHidden(next);
    if (!db) return;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'report_adjust'), { tableHidden: next }, { merge: true });
      showToast(next ? 'បានលាក់តារាង' : 'បានបង្ហាញតារាងវិញ ✅');
    } catch (e) { showToast('មានបញ្ហា: ' + e.message, 'error'); }
  };

  const adjustDecBy = (diff) => {
    const baseVal = decDirty ? (Number(decValue === '' ? 0 : decValue) || 0) : currentDecShown;
    const nextVal = Math.max(0, Math.round(baseVal + diff));
    setDecDirty(true);
    setDecValue(String(nextVal));
  };

  const save = async () => {
    if (!db || saving) return;
    setSaving(true);
    try {
      const adjRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'report_adjust');
      const statsRef = doc(db, 'artifacts', appId, 'public', 'stats');
      let nextMonths = { ...months };

      if (decDirty) {
        const parsedDec = Math.max(0, Math.round(Number(decValue === '' ? 0 : decValue) || 0));
        let latestStats = stats;
        let latestAdjMonths = months;
        try {
          const [sSnap, aSnap] = await Promise.all([
            getDocFromServer(statsRef).catch(() => getDoc(statsRef)),
            getDocFromServer(adjRef).catch(() => getDoc(adjRef)),
          ]);
          if (sSnap.exists()) latestStats = sSnap.data();
          if (aSnap.exists() && aSnap.data()?.months) latestAdjMonths = aSnap.data().months;
        } catch {}

        const oldDecBase = (latestAdjMonths[11] !== undefined && latestAdjMonths[11] !== '') ? Number(latestAdjMonths[11]) : 0;
        const oldDecLive = Number(latestStats?.monthly?.[`${year}-12`] || 0);
        const oldDecShown = Math.max(0, oldDecBase + oldDecLive);
        const delta = parsedDec - oldDecShown;
        const prevGuestSkip = Number(latestStats?.guestSkipCount || 0);
        const nextGuestSkip = Math.max(0, prevGuestSkip + delta);

        await setDoc(statsRef, {
          monthly: { [`${year}-12`]: parsedDec },
          guestSkipCount: nextGuestSkip,
        }, { merge: true });

        nextMonths[11] = 0;
        setMonths(nextMonths);
        setDecValue(String(parsedDec));
        setDecDirty(false);
      }

      await setDoc(adjRef, {
        registeredBase: Number(regBase || 0),
        months: nextMonths,
      }, { merge: true });
      showToast('រក្សាទុករបាយការណ៍រួចរាល់ ✅');
    } catch (e) { showToast('រក្សាទុកមិនបាន: ' + e.message, 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4 animate-in fade-in">
      <div className="flex justify-between items-center border-l-4 border-emerald-500 pl-2 gap-2">
        <h3 className="font-black text-[12.5px] text-[#0F2B5C]">កែចំនួនទិន្នន័យរបាយការណ៍</h3>
        <div className="flex gap-1.5">
          <button onClick={toggleHidden} className={`px-3 py-1.5 rounded-lg text-[11px] font-black border ${hidden ? 'bg-sky-50 text-sky-600 border-sky-200' : 'bg-white text-rose-500 border-slate-200'}`}>
            {hidden ? '👁 បង្ហាញតារាងវិញ' : '🙈 លាក់តារាង (Remove)'}
          </button>
          {!hidden && (
            <button onClick={save} disabled={saving} className="bg-[#10b981] disabled:opacity-60 text-white px-4 py-1.5 rounded-lg text-[11px] font-black">
              {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុក'}
            </button>
          )}
        </div>
      </div>

      {hidden ? (
        <p className="text-center text-[11px] font-bold text-slate-400 py-6 border border-dashed border-slate-200 rounded-xl">
          តារាងត្រូវបានលាក់ · ចុច "បង្ហាញតារាងវិញ" ដើម្បីកែបន្ត
        </p>
      ) : (
        <>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
            <label className="text-[11px] font-bold text-slate-600 block">អ្នកចុះឈ្មោះប្រើប្រាស់ (លេខមូលដ្ឋាន)</label>
            <input type="number" value={regBase} onChange={e => setRegBase(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-[14px] font-bold" />
            <p className="text-[11px] text-slate-500 font-bold">
              អ្នកចូលពិតដែលរាប់ហើយ (តុលា-វិច្ឆិកា + ចុះឈ្មោះថ្មី): <span className="text-sky-600">{liveCountForReg}</span> &nbsp;|&nbsp;
              បង្ហាញក្នុងរបាយការណ៍: <span className="text-emerald-600">{registeredTotal}</span>
            </p>
            <div className="pt-1 border-t border-slate-200/80 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] font-bold text-slate-600">
              <span>ខែធ្នូ: <strong className="text-sky-600">{previewDecShown}</strong></span>
              <span>ចំនួនដងចូល+រំលង: <strong className="text-indigo-600">{previewAllTotal}</strong></span>
              <span>អ្នកចុចរំលង: <strong className="text-slate-800">{previewSkipTotal}</strong></span>
              {decDelta !== 0 && (
                <span className={decDelta > 0 ? 'text-emerald-600' : 'text-rose-600'}>
                  ({decDelta > 0 ? `+${decDelta}` : decDelta})
                </span>
              )}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-[12px] text-left">
              <thead className="bg-[#0F2B5C] text-white">
                <tr>
                  <th className="p-2.5">ខែ</th>
                  <th className="p-2.5">កែទិន្នន័យ</th>
                  <th className="p-2.5">ពិត (ស្វ័យប្រវត្តិ)</th>
                  <th className="p-2.5">បង្ហាញ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {khmerMonths.map((m, i) => {
                  const isDec = i === 11;
                  return (
                    <tr key={i} className={isDec ? 'bg-sky-50/40' : ''}>
                      <td className="p-2.5 font-bold text-slate-700">{m}</td>
                      <td className="p-2">
                        {isDec ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => adjustDecBy(-1)}
                              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-black flex items-center justify-center border border-slate-200"
                              aria-label="បន្ថយខែធ្នូ"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="0"
                              value={decValue}
                              onChange={e => { setDecDirty(true); setDecValue(e.target.value); }}
                              className="w-20 bg-white border border-sky-300 rounded-lg px-2 py-1 font-bold text-center"
                            />
                            <button
                              type="button"
                              onClick={() => adjustDecBy(1)}
                              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-black flex items-center justify-center border border-slate-200"
                              aria-label="បន្ថែមខែធ្នូ"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <input
                            type="number"
                            value={months[i] !== undefined ? months[i] : (DEFAULTS[i] || 0)}
                            onChange={e => setMonths({ ...months, [i]: e.target.value })}
                            className="w-20 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 font-bold"
                          />
                        )}
                      </td>
                      <td className="p-2.5 text-sky-600 font-bold">{liveOf(i)}</td>
                      <td className="p-2.5 font-black text-emerald-600">{isDec ? previewDecShown : baseOf(i) + liveOf(i)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

const AdminDashboard = ({ locations = [], setLocations, pendingLocations = [], usersList = [], cyberLogs = [], activityLogs = [], notifications = [], chats = [], dbRegions, setDbRegions, db, appId, authReady = true, fbAuthUid = '', showToast, setCurrentView, setIsAdmin, chatTargets = [], setChatTargets, appeals = [], setAppeals, cosmicTheme, setCosmicTheme, customBg, setCustomBg, appLogo, setAppLogo, gatewayBg, setGatewayBg, chatFeatureEnabled, setChatFeatureEnabled, boostModeEnabled, setBoostModeEnabled, boostFeatureRemoved, setBoostFeatureRemoved, homeBannerIcon, setHomeBannerIcon }) => {
  const [activeTab, setActiveTab] = useState('data'); 
  const [sendMode, setSendMode] = useState('all');
  const [selectedMsgTargets, setSelectedMsgTargets] = useState([]);
  const [msgUserSearch, setMsgUserSearch] = useState('');
  const [activitySubTab, setActivitySubTab] = useState('actions');
  const [securitySubTab, setSecuritySubTab] = useState('breach');
  const [activityFilter, setActivityFilter] = useState('all');
  const [isRestoringActivity, setIsRestoringActivity] = useState(false);
  const [editingLoc, setEditingLoc] = useState(null);
  const [showJsonContacts, setShowJsonContacts] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [selectedUsersForDelete, setSelectedUsersForDelete] = useState([]);

  // States for Image Blur Drawing Feature
  const [blurModeActive, setBlurModeActive] = useState(false);
  const editorCanvasRef = useRef(null);
  const blurredOffscreenCanvasRef = useRef(null);
  const [isDrawingBlur, setIsDrawingBlur] = useState(false);

  const initBlurEditor = (e) => {
      e.stopPropagation();
      setBlurModeActive(true);
      setTimeout(() => {
          const img = new Image();
          img.onload = () => {
              const canvas = editorCanvasRef.current;
              if (!canvas) return;
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0);

              const offCanvas = document.createElement('canvas');
              offCanvas.width = img.width;
              offCanvas.height = img.height;
              const oCtx = offCanvas.getContext('2d');
              oCtx.filter = 'blur(20px)'; // កម្រិតភាពព្រិល (Blur Radius)
              oCtx.drawImage(img, 0, 0);
              blurredOffscreenCanvasRef.current = offCanvas;
          };
          img.src = editingLoc.image;
      }, 50);
  };

  const handleBlurPointerMove = (e) => {
      if (!isDrawingBlur || !blurModeActive) return;
      const canvas = editorCanvasRef.current;
      const blurCanvas = blurredOffscreenCanvasRef.current;
      if (!canvas || !blurCanvas) return;

      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;

      let clientX = e.clientX;
      let clientY = e.clientY;
      if (e.touches && e.touches.length > 0) {
         clientX = e.touches[0].clientX;
         clientY = e.touches[0].clientY;
      } else if (clientX === undefined) {
         return;
      }

      const x = (clientX - rect.left) * scaleX;
      const y = (clientY - rect.top) * scaleY;

      const ctx = canvas.getContext('2d');
      const brushSize = Math.max(canvas.width, canvas.height) * 0.04; // ទំហំជក់គូស Blur

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, brushSize, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(blurCanvas, 0, 0);
      ctx.restore();
  };

  const saveBlurEdit = () => {
      const canvas = editorCanvasRef.current;
      if (canvas) {
         setEditingLoc({...editingLoc, image: canvas.toDataURL('image/jpeg', 0.9)});
      }
      setBlurModeActive(false);
  };

  const [howToData, setHowToData] = useState(() => {
      try {
          const cached = localStorage.getItem('tp_cache_how_to_use');
          if (cached) {
              const parsed = JSON.parse(cached);
              return {
                  guides: Array.isArray(parsed?.guides) ? parsed.guides : [],
                  videoUrl: safeStr(parsed?.videoUrl)
              };
          }
      } catch(e) {}
      return { guides: [], videoUrl: '' };
  });
  const [howToLoaded, setHowToLoaded] = useState(false);
  const [howToLoading, setHowToLoading] = useState(false);
  const [howToError, setHowToError] = useState('');
  const [isSavingHowTo, setIsSavingHowTo] = useState(false);
  const howToDirtyRef = useRef(false);

  const normalizeHowToPayload = (raw) => ({
      guides: Array.isArray(raw?.guides) ? raw.guides.map(g => ({
          title: safeStr(g?.title),
          text: safeStr(g?.text),
          image: safeStr(g?.image)
      })) : [],
      videoUrl: safeStr(raw?.videoUrl)
  });

  const loadHowToFromDb = async (force = false) => {
      if (!db || !appId) return;
      setHowToLoading(true);
      setHowToError('');
      try {
          await ensureFirebaseAuth();
          const howToRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'how_to_use');
          let snap = null;
          let serverErrMsg = '';
          try {
              snap = await getDocFromServer(howToRef);
          } catch (serverErr) {
              serverErrMsg = serverErr?.code ? `${serverErr.code}: ${serverErr.message}` : (serverErr?.message || '');
              snap = await getDoc(howToRef);
          }
          if (snap && snap.exists()) {
              const normalized = normalizeHowToPayload(snap.data());
              try { localStorage.setItem('tp_cache_how_to_use', JSON.stringify(normalized)); } catch(e) {}
              if (!howToDirtyRef.current || force) {
                  setHowToData(normalized);
                  if (force) howToDirtyRef.current = false;
              }
              setHowToLoaded(true);
              setHowToError('');
          } else if (snap && !snap.metadata?.fromCache) {
              setHowToLoaded(true);
          } else if (serverErrMsg) {
              setHowToError(serverErrMsg);
          }
      } catch (err) {
          setHowToError(err?.code ? `${err.code}: ${err.message}` : (err?.message || 'មិនអាចទាញទិន្នន័យបានទេ'));
      } finally {
          setHowToLoading(false);
      }
  };

  useEffect(() => {
      if (!db || !appId || !authReady) return;
      loadHowToFromDb(false);
      const howToRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'how_to_use');
      const unsub = onSnapshot(howToRef, (docSnap) => {
          if (docSnap.exists()) {
              const normalized = normalizeHowToPayload(docSnap.data());
              try { localStorage.setItem('tp_cache_how_to_use', JSON.stringify(normalized)); } catch(e) {}
              if (!howToDirtyRef.current) {
                  setHowToData(normalized);
              }
              setHowToLoaded(true);
              setHowToLoading(false);
              setHowToError('');
          } else if (!docSnap.metadata?.fromCache) {
              setHowToLoaded(true);
              setHowToLoading(false);
          }
      }, (err) => {
          setHowToLoading(false);
          if (err?.code === 'permission-denied') {
              ensureFirebaseAuth().then((u) => {
                  if (u) loadHowToFromDb(false);
                  else setHowToError('permission-denied: សូមពិនិត្យការភ្ជាប់អ៊ីនធឺណិត រួចចុច "ទាញឡើងវិញ"');
              });
          } else {
              setHowToError(err?.code ? `${err.code}: ${err.message}` : 'Error loading how_to_use');
          }
      });
      return () => unsub();
  }, [db, appId, authReady, fbAuthUid]);

  useEffect(() => {
      if (activeTab === 'how_to' && !howToDirtyRef.current) {
          loadHowToFromDb(false);
      }
  }, [activeTab, authReady, fbAuthUid]);

  const [confirmAction, setConfirmAction] = useState(null);
  const [monitoringUser, setMonitoringUser] = useState(null);
  const [monitoringTarget, setMonitoringTarget] = useState('Admin');

  const openConfirm = (title, message, action) => setConfirmAction({ title, message, action });
  
  const handleConfirm = async () => {
     if (confirmAction && confirmAction.action) {
        await confirmAction.action();
     }
     setConfirmAction(null);
  };

  const [newCommune, setNewCommune] = useState('');
  const [newVillage, setNewVillage] = useState('');
  const [selectedCommune, setSelectedCommune] = useState('');
  
  const [newChatLabel, setNewChatLabel] = useState('');
  const [newChatRole, setNewChatRole] = useState('');
  const [newChatAvatar, setNewChatAvatar] = useState('');
  const [newChatDistrictType, setNewChatDistrictType] = useState('រតនមណ្ឌល');
  const [newChatCustomDistrict, setNewChatCustomDistrict] = useState('');

  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [editingBroadcast, setEditingBroadcast] = useState(null);
  const [editBroadcastText, setEditBroadcastText] = useState('');

  const handleApprove = async (id, authorUid) => { 
      try {
        if (!db) throw new Error("Offline mode");
        const targetId = String(id || '');
        if (!targetId) throw new Error("Invalid ID");

        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_admin_data', targetId), { status: 'approved' }); 
        
        if (authorUid) {
           await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), { 
               targetId: String(authorUid),
               title: 'សំណើរជោគជ័យ ✅',
               msg: 'Admin បានព្រមលើសំណើររបស់អ្នក។ ទិន្នន័យត្រូវបានបញ្ចូលទៅក្នុងប្រព័ន្ធផ្លូវការ។',
               type: 'success',
               timestamp: Date.now() 
           }).catch(()=>{});
        }
        showToast('អនុម័តជោគជ័យ ✅', 'success'); 
        if (typeof setLocations === 'function') {
           setLocations(prev => (prev || []).map(l => l && l.id === id ? { ...l, status: 'approved' } : l).filter(Boolean));
        }
      } catch (err) {
        showToast('កំហុសក្នុងការអនុម័ត: ' + err.message, 'error');
      }
  };
  
  const handleReject = (id, authorUid) => { 
      openConfirm("បញ្ជាក់ការបដិសេធ", "តើអ្នកពិតជាចង់បដិសេធ និងលុបសំណើរនេះមែនទេ?", async () => {
        try {
          if (!db) throw new Error("Offline execution");
          const targetId = String(id || '');
          
          await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_admin_data', targetId)); 
          if (authorUid) {
              await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), { 
                  targetId: String(authorUid),
                  title: 'បដិសេធ ❌',
                  msg: 'Admin មិនព្រមលើសំណើររបស់អ្នកទេ។ សំណើរត្រូវបានលុបចោល។',
                  type: 'error',
                  timestamp: Date.now() 
              }).catch(()=>{});
          }
          showToast('បានបដិសេធសំណើរ', 'error'); 
          if (typeof setLocations === 'function') {
             setLocations(prev => (prev || []).filter(l => l && l.id !== id));
          }
        } catch (err) {
          showToast('កំហុសការបដិសេធ: ' + err.message, 'error');
        }
      });
  };

  const confirmDeleteLocation = (id) => {
      openConfirm("បញ្ជាក់ការលុប", "តើអ្នកពិតជាចង់លុបទិន្នន័យទីតាំងនេះមែនទេ?", async () => {
         try {
           if (db) await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_admin_data', id));
           showToast('លុបទិន្នន័យបានជោគជ័យ');
         } catch (e) {}
         if (typeof setLocations === 'function') {
            setLocations(prev => (prev || []).filter(l => l && l.id !== id));
         }
      });
  };

  const clearLog = (id = null, kind = 'breach') => {
      openConfirm("បញ្ជាក់ការលុប", "តើអ្នកពិតជាចង់លុបកំណត់ត្រាសុវត្ថិភាពនេះមែនទេ?", async () => {
         if (db) {
            if (id) {
              await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cyber_logs', id)).catch(() => {});
            } else {
              const targets = (cyberLogs || []).filter(l => l && (kind === 'device_admin' ? l.entryKind === 'device_admin' : l.entryKind !== 'device_admin'));
              await Promise.all(targets.map(l => deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cyber_logs', l.id)).catch(() => {})));
            }
         }
         showToast('សម្អាតបានជោគជ័យ');
      });
  };
  
  const handleAdminLogout = () => {
     setIsAdmin(false);
     setCurrentView('home');
     showToast('បានចាកចេញពី Admin');
  };

  const handleWipeAllUsers = () => {
      openConfirm(
         "បញ្ជាក់ការលុបសមាជិកទាំងអស់", 
         "សកម្មភាពនេះនឹងលុបគណនីសមាជិកទាំងអស់ ចេញពីប្រព័ន្ធទាំងស្រុង។ តើអ្នកចង់បន្តទេ?", 
         async () => {
            showToast('កំពុងដំណើរការលុបសមាជិក...', 'info');
            if (db) {
               for (const userObj of usersList) {
                  // Keep the primary static Admin 'ramit' reference
                  if (userObj.id && userObj.id !== 'admin_ramit_fixed_uid') {
                     await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', userObj.id)).catch(()=>{});
                  }
               }
               chats.forEach(async msg => {
                  if (msg && msg.id) {
                     await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA', msg.id)).catch(()=>{});
                  }
               });
            }
            showToast(`បានលុបគណនីសមាជិកទាំងអស់រួចរាល់`);
         }
      );
  };

  const handleBulkDeleteUsers = () => {
      if (selectedUsersForDelete.length === 0) return;
      openConfirm(
         `លុបគណនី (${selectedUsersForDelete.length})`, 
         `តើអ្នកពិតជាចង់លុបគណនីដែលបានជ្រើសរើសទាំង ${selectedUsersForDelete.length} នេះមែនទេ?`, 
         async () => {
            if (db) {
               for (const uid of selectedUsersForDelete) {
                  await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', uid)).catch(()=>{});
               }
            }
            setSelectedUsersForDelete([]);
            showToast(`បានលុបគណនី ${selectedUsersForDelete.length} ជោគជ័យ`);
         }
      );
  };

  const generateCSV = (users) => {
      if (!users || users.length === 0) return '';
      const headers = ['UID', 'Username', 'Role', 'Status', 'Last Active', 'Warnings'];
      const rows = users.map(u => [
          u.id,
          u.username || 'N/A',
          u.role || 'user',
          u.isBanned ? 'Banned' : 'Active',
          new Date(u.lastActive || Date.now()).toLocaleString(),
          u.warnings || 0
      ].map(field => `"${String(field).replace(/"/g, '""')}"`).join(','));
      // Add UTF-8 BOM (\ufeff) to make sure Khmer characters show correctly in Excel
      return ["\ufeff" + headers.join(','), ...rows].join('\n');
  };

  const handleDownloadData = () => {
      const csvContent = generateCSV(usersList);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Users_Data_${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('ទាញយកទិន្នន័យជោគជ័យ ✅', 'success');
  };

  const handleSaveToUSB = async () => {
      const csvContent = generateCSV(usersList);
      try {
          if (!window.showSaveFilePicker) {
              showToast('កម្មវិធីរុករករបស់អ្នកមិនគាំទ្រ File System Access API ទេ, កំពុងប្រើប្រាស់របៀបធម្មតា', 'info');
              return handleDownloadData(); 
          }
          
          const fileHandle = await window.showSaveFilePicker({
              suggestedName: `Users_Data_${new Date().toISOString().slice(0,10)}.csv`,
              types: [{
                  description: 'CSV File',
                  accept: { 'text/csv': ['.csv'] },
              }],
          });
          
          const writable = await fileHandle.createWritable();
          const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
          await writable.write(blob);
          await writable.close();
          
          showToast('បានរក្សាទុកទិន្នន័យទៅទីតាំងដែលបានជ្រើសរើសជោគជ័យ ✅', 'success');
      } catch (error) {
          if (error.name !== 'AbortError') {
              showToast('មានបញ្ហាក្នុងការរក្សាទុកឯកសារ', 'error');
          }
      }
  };

  const handleWarnUser = (userObj) => {
      openConfirm("បញ្ជូនការព្រមាន", `តើអ្នកចង់បញ្ជូនសារព្រមានជាផ្លូវការទៅកាន់ ${userObj.username} ដែរឬទេ?`, async () => {
         if (db) {
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', userObj.id), { warnings: increment(1) }).catch(()=>{});
            await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), {
               targetId: userObj.id,
               title: 'ការព្រមានពីអភិបាលប្រព័ន្ធ ⚠️',
               msg: 'សកម្មភាពសន្ទនារបស់អ្នកត្រូវបានតាមដាន। សូមរក្សាពាក្យសម្តីសមរម្យ។',
               type: 'error',
               timestamp: Date.now()
            }).catch(()=>{});
         }
         showToast(`បានព្រមាន ${userObj.username} ជោគជ័យ`);
      });
  };

  const handleBanUser = (userObj) => {
      openConfirm("ដក Device (Ban)", `តើអ្នកពិតជាចង់ផ្តាច់ និងដកសិទ្ធិប្រើប្រាស់ពី ${userObj.username} ជារៀងរហូតមែនទេ? (គណនីនឹងត្រូវ Block)`, async () => {
         if (db) await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', userObj.id), { isBanned: true }).catch(()=>{});
         showToast(`បានដក Device របស់ ${userObj.username} រួចរាល់!`, 'error');
      });
  };

  const handleForceLogoutUser = (userObj) => {
      openConfirm("លុបគណនីចេញពីទូរស័ព្ទ (Force Wiping Device)", `សកម្មភាពនេះនឹងលុបគណនី ${userObj.username} ចេញពីទូរស័ព្ទ និងផ្តាច់ទិន្នន័យទាំងអស់ភ្លាមៗ។ ចង់បន្តទេ?`, async () => {
         if (db) {
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', userObj.id), { forceLogout: true });
            await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', userObj.id)).catch(()=>{});
         }
         showToast(`បានបញ្ជាលុប Web App ចេញពីទូរស័ព្ទរបស់ ${userObj.username} រួចរាល់!`, 'success');
      });
  };

  const handleDeleteTrollUser = (userObj) => {
      openConfirm(
         `លុបគណនី ${userObj.username}`, 
         `តើអ្នកពិតជាចង់លុបគណនីរបស់ ${userObj.username} មែនទេ?`, 
         async () => {
            if (db) {
               await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', userObj.id)).catch(()=>{});
               chats.forEach(async msg => {
                  if (msg && msg.userId === userObj.id) {
                     await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA', msg.id)).catch(()=>{});
                  }
               });
            }
            showToast(`បានលុបគណនី ${userObj.username} ជោគជ័យ`);
         }
      );
  };

  const handleApproveAppeal = async (appealItem) => {
      try {
         if (db) {
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_data', appealItem.userId), { isBanned: false, warnings: 0 });
            await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'appeals', appealItem.userId));
            await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), {
               targetId: appealItem.userId,
               title: 'គណនីត្រូវបានបើកវិញជោគជ័យ ✅',
               msg: 'សំណើរសុំសម្រុះសម្រួលរបស់អ្នកត្រូវបានអនុម័ត। គណនីត្រូវបានបើកឲ្យប្រើប្រាស់ធម្មតាវិញហើយ។',
               type: 'success',
               timestamp: Date.now()
            });
         }
         showToast('បានយល់ព្រមបើកគណនីឡើងវិញ');
      } catch (err) {}
  };

  const handleRejectAppeal = async (appealItem) => {
      try {
         if (db) {
            await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'appeals', appealItem.userId));
            await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), {
               targetId: appealItem.userId,
               title: 'សំណើរសម្រុះសម្រួលត្រូវបានបដិសេធ ❌',
               msg: 'សំណើរសុំសម្រុះសម្រួលរបស់អ្នកត្រូវបានបដិសេធ।',
               type: 'error',
               timestamp: Date.now()
            });
         }
         showToast('បានបដិសេធសំណើរសម្រុះសម្រួល', 'error');
      } catch (err) {}
  };

  const [isSavingRegion, setIsSavingRegion] = useState(false);

  const fetchLatestRegionsData = async () => {
      const fallback = dbRegions && typeof dbRegions === 'object' ? dbRegions : DEFAULT_REGIONS;
      if (!db || !appId) return fallback;
      await ensureFirebaseAuth();
      const regionsRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'regions');
      try {
          const serverSnap = await getDocFromServer(regionsRef);
          if (serverSnap.exists() && serverSnap.data()?.data) {
              return serverSnap.data().data;
          }
      } catch (serverErr) {
          try {
              const cacheSnap = await getDoc(regionsRef);
              if (cacheSnap.exists() && cacheSnap.data()?.data) {
                  return cacheSnap.data().data;
              }
          } catch (cacheErr) {}
      }
      return fallback;
  };

  const handleAddCommune = async (e) => {
     e.preventDefault();
     const cleanCommune = newCommune.trim();
     if (!cleanCommune || isSavingRegion) return;
     setIsSavingRegion(true);
     try {
         const latestRegions = await fetchLatestRegionsData();
         const currentData = (latestRegions && latestRegions["រតនមណ្ឌល"]) ? { ...latestRegions["រតនមណ្ឌល"] } : {};
         if (Object.prototype.hasOwnProperty.call(currentData, cleanCommune)) {
             return showToast('ឃុំនេះមានរួចហើយ!', 'error');
         }
         const updated = { ...latestRegions, "រតនមណ្ឌល": { ...currentData, [cleanCommune]: [] } };
         if (db) {
             await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'regions'), { data: updated }, { merge: true });
         }
         if (typeof setDbRegions === 'function') setDbRegions(updated);
         try { localStorage.setItem('tp_cache_regions', JSON.stringify(updated)); } catch(err) {}
         showToast('បន្ថែមឃុំ និងរក្សាទុកក្នុង Database ជោគជ័យ ✅');
         setNewCommune('');
     } catch(err) {
         showToast('កំហុសពីប្រព័ន្ធ: ' + err.message, 'error');
     } finally {
         setIsSavingRegion(false);
     }
  };

  const handleAddVillage = async (e) => {
     e.preventDefault();
     const cleanVillage = newVillage.trim();
     if (!selectedCommune || !cleanVillage) return showToast('សូមជ្រើសរើសឃុំ និងវាយឈ្មោះភូមិសិន', 'error');
     if (isSavingRegion) return;
     setIsSavingRegion(true);
     try {
         const latestRegions = await fetchLatestRegionsData();
         const currentData = (latestRegions && latestRegions["រតនមណ្ឌល"]) ? { ...latestRegions["រតនមណ្ឌល"] } : {};
         const currentVillages = Array.isArray(currentData[selectedCommune]) ? [...currentData[selectedCommune]] : [];
         if (currentVillages.includes(cleanVillage)) {
             return showToast('ភូមិនេះមានរួចហើយ!', 'error');
         }
         const updated = { ...latestRegions, "រតនមណ្ឌល": { ...currentData, [selectedCommune]: [...currentVillages, cleanVillage] } };
         if (db) {
             await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'regions'), { data: updated }, { merge: true });
         }
         if (typeof setDbRegions === 'function') setDbRegions(updated);
         try { localStorage.setItem('tp_cache_regions', JSON.stringify(updated)); } catch(err) {}
         showToast('បន្ថែមភូមិ និងរក្សាទុកក្នុង Database ជោគជ័យ ✅');
         setNewVillage('');
     } catch(err) {
         showToast('កំហុសពីប្រព័ន្ធ: ' + err.message, 'error');
     } finally {
         setIsSavingRegion(false);
     }
  };

  const handleDeleteCommune = (cName) => {
     openConfirm("បញ្ជាក់ការលុប", `តើអ្នកពិតជាចង់លុបឃុំ ${cName} មែនទេ?`, async () => {
         if (isSavingRegion) return;
         setIsSavingRegion(true);
         try {
             const latestRegions = await fetchLatestRegionsData();
             const currentData = latestRegions && latestRegions["រតនមណ្ឌល"] ? { ...latestRegions["រតនមណ្ឌល"] } : {};
             delete currentData[cName];
             const updatedRegions = { ...latestRegions, "រតនមណ្ឌល": currentData };
             if (db) {
                 await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'regions'), { data: updatedRegions }, { merge: true });
             }
             if (typeof setDbRegions === 'function') setDbRegions(updatedRegions);
             try { localStorage.setItem('tp_cache_regions', JSON.stringify(updatedRegions)); } catch(err) {}
             showToast('លុបឃុំចេញពី Database ជោគជ័យ ✅');
         } catch(err) {
             showToast('កំហុសពីប្រព័ន្ធ: ' + err.message, 'error');
         } finally {
             setIsSavingRegion(false);
         }
     });
  };

  const handleDeleteVillage = (cName, vName) => {
     openConfirm("បញ្ជាក់ការលុប", `តើអ្នកពិតជាចង់លុបភូមិ ${vName} មែនទេ?`, async () => {
         if (isSavingRegion) return;
         setIsSavingRegion(true);
         try {
             const latestRegions = await fetchLatestRegionsData();
             const currentData = latestRegions && latestRegions["រតនមណ្ឌល"] ? { ...latestRegions["រតនមណ្ឌល"] } : {};
             const currentVillages = Array.isArray(currentData[cName]) ? currentData[cName] : [];
             const updatedVillages = currentVillages.filter(v => v !== vName);
             const updatedRegions = { ...latestRegions, "រតនមណ្ឌល": { ...currentData, [cName]: updatedVillages } };
             if (db) {
                 await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'regions'), { data: updatedRegions }, { merge: true });
             }
             if (typeof setDbRegions === 'function') setDbRegions(updatedRegions);
             try { localStorage.setItem('tp_cache_regions', JSON.stringify(updatedRegions)); } catch(err) {}
             showToast('លុបភូមិចេញពី Database ជោគជ័យ ✅');
         } catch(err) {
             showToast('កំហុសពីប្រព័ន្ធ: ' + err.message, 'error');
         } finally {
             setIsSavingRegion(false);
         }
     });
  };

  const handleAddChatTarget = async (e) => {
     e.preventDefault();
     if(!newChatLabel.trim()) return;
     const id = crypto.randomUUID();
     const districtToSave = newChatDistrictType === 'ផ្សេងៗ' ? newChatCustomDistrict : 'រតនមណ្ឌល';
     if (db) {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'chat_targets', id), {
           id,
           label: newChatLabel,
           role: newChatRole || 'ភ្នាក់ងារ',
           district: districtToSave,
           avatar: newChatAvatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
           status: 'online',
           isDefault: false,
           timestamp: Date.now()
        }).catch(()=>{});
     }
     setNewChatLabel('');
     setNewChatRole('');
     setNewChatAvatar('');
     setNewChatCustomDistrict('');
     showToast('បន្ថែមទំនាក់ទំនងឆាតថ្មីជោគជ័យ ✅');
  };

  const handleDeleteChatTarget = (id) => {
     openConfirm("បញ្ជាក់ការលុប", "តើអ្នកពិតជាចង់លុបទំនាក់ទំនងឆាតនេះមែនទេ?", async () => {
         if (db) await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'chat_targets', id)).catch(()=>{});
         showToast('លុបជោគជ័យ ✅');
     });
  };

  const toggleCosmicTheme = async () => {
      const targetState = !cosmicTheme;
      setCosmicTheme(targetState);
      if (db) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme'), { cosmicTheme: targetState }, { merge: true }).catch(()=>{});
      showToast(`បានកំណត់ Theme ថ្មីស្ថាពរ`);
  };

  const toggleChatFeature = async () => {
      const targetState = !chatFeatureEnabled;
      setChatFeatureEnabled(targetState);
      if (db) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme'), { chatFeatureEnabled: targetState }, { merge: true }).catch(()=>{});
      showToast(`បាន${targetState ? 'បើក' : 'បិទ'}មុខងារឆាត`);
  };

  const toggleBoostMode = async () => {
      const targetState = !boostModeEnabled;
      setBoostModeEnabled(targetState);
      if (db) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme'), { boostModeEnabled: targetState }, { merge: true }).catch(()=>{});
      showToast(`បាន${targetState ? 'បើក' : 'បិទ'} មុខងារបង្កើនចំនួនអ្នកប្រើប្រាស់ (Boost)`);
  };

  const handleRemoveBoostFeature = () => {
      openConfirm("បញ្ជាក់ការលុបមុខងារ", "តើអ្នកពិតជាចង់លុបប៊ូតុងមុខងារនេះចេញពីផ្ទាំង Admin មែនទេ? (សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ)", async () => {
          setBoostFeatureRemoved(true);
          if (db) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme'), { boostFeatureRemoved: true, boostModeEnabled: false }, { merge: true }).catch(()=>{});
          showToast("បានលុបមុខងារចេញពីផ្ទាំង Admin រួចរាល់");
      });
  };

  const handleCustomBgChange = async (colorHex) => {
      setCustomBg(colorHex);
      if (db) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme'), { customBg: colorHex }, { merge: true }).catch(()=>{});
      showToast('រក្សាទុកផ្ទៃពណ៌ Background ជោគជ័យ');
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = async () => {
       const b64 = r.result;
       setAppLogo(b64);
       if (db) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme'), { appLogo: b64 }, { merge: true }).catch(()=>{});
       showToast('ប្តូររូបភាព Logo សាលាបានជោគជ័យ ✅');
    };
    r.readAsDataURL(file);
  };
  const handleSendAdminMessage = () => {
  const text = broadcastMessage.trim();
  if (!text) return showToast('សូមសរសេរសារសិន', 'error');
  if (!db) return showToast('Offline Sandbox Mode');
  const realUsers = (usersList || []).filter(u => u && u.id && u.id !== 'admin_ramit_fixed_uid' && u.username && u.username !== 'ភ្ញៀវ');
  const targets = sendMode === 'all' ? realUsers : realUsers.filter(u => selectedMsgTargets.includes(u.id));
  if (sendMode === 'select' && targets.length === 0) return showToast('សូមជ្រើសរើសអ្នកទទួលយ៉ាងហោចណាស់ម្នាក់', 'error');
  const confirmText = sendMode === 'all'
    ? (realUsers.length > 0 ? `ផ្ញើសារទៅអ្នកប្រើទាំងអស់ (${realUsers.length} នាក់)?` : 'ផ្ញើសារទៅអ្នកប្រើទាំងអស់?')
    : `ផ្ញើសារទៅ ${targets.length} នាក់?`;
  openConfirm('ផ្ញើសារ', confirmText, async () => {
    const now = Date.now();
    const base = { msgType: 'text', userId: 'admin_ramit_fixed_uid', userName: 'ADMIN-SUPPORT', seen: false, edited: false, text };
    if (sendMode === 'all') {
      await Promise.all([
        addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA'), { ...base, target: 'all', timestamp: now }).catch(() => {}),
        addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), {
          targetId: 'all', sentBy: 'admin_ramit_fixed_uid', sendMode: 'all', title: '📢 សារពី Admin', msg: text, type: 'info', timestamp: now
        }).catch(() => {}),
      ]);
    } else {
      await Promise.all(targets.flatMap(u => [
        addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA'), { ...base, target: u.id, timestamp: now }).catch(() => {}),
        addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), {
          targetId: u.id, sentBy: 'admin_ramit_fixed_uid', sendMode: 'select', title: '📢 សារពី Admin', msg: text, type: 'info', timestamp: now
        }).catch(() => {}),
      ]));
    }
    setBroadcastMessage('');
    setSelectedMsgTargets([]);
    showToast(sendMode === 'all' ? 'បានផ្ញើសារទៅអ្នកប្រើទាំងអស់ ✅' : `បានផ្ញើសារទៅ ${targets.length} នាក់ ✅`);
  });
};
  const handleSendBroadcast = async () => {
    const text = broadcastMessage.trim();
    if (!text) return showToast('សូមបញ្ជូលសារប្រកាសសិន', 'error');
    if (!db) return showToast('Offline Sandbox Mode');
    
    openConfirm("ផ្ញើសារប្រកាស (Broadcast)", "តើអ្នកពិតជាចង់ផ្ញើសារនេះទៅកាន់ User ទាំងអស់មែនទេ? សារនេះនឹងធ្លាក់ចូលប្រអប់សាររបស់ User គ្រប់ៗគ្នា។", async () => {
        try {
            const now = Date.now();
            await Promise.all([
              addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'CHAT_DATA'), {
                text, 
                msgType: 'text',
                target: 'all', 
                userId: 'admin_ramit_fixed_uid', 
                userName: 'ADMIN-SUPPORT', 
                seen: false,
                edited: false,
                timestamp: now
              }),
              addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_notifications'), {
                targetId: 'all',
                sentBy: 'admin_ramit_fixed_uid',
                sendMode: 'all',
                title: '📢 សារប្រកាសពី Admin',
                msg: text,
                type: 'info',
                timestamp: now
              })
            ]);

            setBroadcastMessage('');
            showToast('បានផ្ញើសារប្រកាសទៅកាន់ User ទាំងអស់រួចរាល់ ✅', 'success');
        } catch (e) {
            showToast('មានបញ្ហាក្នុងការបញ្ជូន', 'error');
        }
    });
  };

  const searchedUsersList = useMemo(() => {
     return (usersList || []).filter(u => {
        if (!u || !u.username || u.username === 'ភ្ញៀវ') return false; 
        const nameMatch = safeStr(u.username).toLowerCase().includes(userSearchQuery.toLowerCase());
        const uidMatch = safeStr(u.id).toLowerCase().includes(userSearchQuery.toLowerCase());
        return nameMatch || uidMatch;
     });
  }, [usersList, userSearchQuery]);

  const registeredUsers = (usersList || []).filter(u => u && u.id !== 'admin_ramit_fixed_uid' && u.username && u.username !== 'ភ្ញៀវ');
  const onlineNow = registeredUsers.filter(u => (Date.now() - (u.lastActive || 0)) < 120000).length;
  return (
    <div className="w-full max-w-5xl mx-auto space-y-3 pb-10 flex-1 font-khmer text-slate-800 animate-in fade-in">
      <ConfirmModal isOpen={!!confirmAction} title={confirmAction?.title} message={confirmAction?.message} onConfirm={handleConfirm} onCancel={() => setConfirmAction(null)} />

      {/* Edit Location Modal */}
      {editingLoc && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-4 pointer-events-auto">
          <div className="relative w-full max-w-lg bg-white rounded-[20px] overflow-hidden shadow-2xl flex flex-col max-h-[90dvh] border border-slate-200 animate-in zoom-in-95 duration-300">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
              <h2 className="text-[14px] font-black text-[#0F2B5C] flex items-center gap-1.5"><Edit3 className="w-4.5 h-4.5 text-[#38BDF8]" /> កែប្រែទិន្នន័យទីតាំង</h2>
              <button type="button" onClick={() => { setEditingLoc(null); setBlurModeActive(false); }} className="p-1.5 bg-white shadow-sm border border-slate-200 rounded-full text-slate-500 hover:text-rose-500">
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
            
            <div className="p-4 overflow-y-auto flex-1 bg-white space-y-4 pb-20 font-khmer">
              <div>
                 <label className="text-[11px] font-bold text-slate-700 block mb-1 uppercase tracking-wider">ចំណងជើង / ឈ្មោះទីតាំង *</label>
                 <input type="text" value={editingLoc.title || ''} onChange={e=>setEditingLoc({...editingLoc, title: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-[15px] outline-none font-bold text-slate-800" />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1 uppercase tracking-wider">ប្រភេទ Category *</label>
                <input type="text" value={editingLoc.category || ''} onChange={e=>setEditingLoc({...editingLoc, category: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-[15px] outline-none font-bold text-slate-800" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                  <div>
                      <label className="text-[11px] font-bold text-slate-500 block mb-1 uppercase tracking-wider">ស្រុក</label>
                      <input type="text" value={editingLoc.district || ''} onChange={e=>setEditingLoc({...editingLoc, district: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-[15px] outline-none font-bold text-slate-800" />
                  </div>
                  <div>
                      <label className="text-[11px] font-bold text-slate-500 block mb-1 uppercase tracking-wider">ឃុំ</label>
                      <input type="text" value={editingLoc.commune || ''} onChange={e=>setEditingLoc({...editingLoc, commune: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-[15px] outline-none font-bold text-slate-800" />
                  </div>
              </div>
              
              <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1 uppercase tracking-wider">ភូមិ</label>
                  <input type="text" value={editingLoc.village || ''} onChange={e=>setEditingLoc({...editingLoc, village: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-[15px] outline-none font-bold text-slate-800" />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1 uppercase">រូបភាព (ចុចលើរូបដើម្បីប្តូរ / គូស Blur) *</label>
                
                {blurModeActive ? (
                   <div className="flex flex-col gap-2 animate-in fade-in">
                      <div className="relative w-full bg-slate-100 rounded-xl overflow-hidden shadow-inner flex justify-center items-center h-48 touch-none border-2 border-[#0F2B5C]">
                         <canvas
                            ref={editorCanvasRef}
                            onMouseDown={(e) => { setIsDrawingBlur(true); handleBlurPointerMove(e); }}
                            onMouseMove={handleBlurPointerMove}
                            onMouseUp={() => setIsDrawingBlur(false)}
                            onMouseLeave={() => setIsDrawingBlur(false)}
                            onTouchStart={(e) => { setIsDrawingBlur(true); handleBlurPointerMove(e); }}
                            onTouchMove={(e) => { e.preventDefault(); handleBlurPointerMove(e); }}
                            onTouchEnd={() => setIsDrawingBlur(false)}
                            className="max-w-full max-h-full object-contain cursor-crosshair touch-none"
                         />
                         <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-black/70 text-white text-[10px] px-3 py-1.5 rounded-full backdrop-blur-sm pointer-events-none font-bold shadow-lg flex items-center gap-1.5">
                            👆 អូសដៃគូសលើរូបដើម្បីធ្វើឲ្យព្រិល
                         </div>
                      </div>
                      <div className="flex gap-2">
                         <button type="button" onClick={() => setBlurModeActive(false)} className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl text-[12px] font-bold border border-slate-200 active:scale-95 transition-transform">បោះបង់</button>
                         <button type="button" onClick={saveBlurEdit} className="flex-1 bg-[#10b981] text-white py-2.5 rounded-xl text-[12px] font-black shadow-sm flex justify-center items-center gap-1 active:scale-95 transition-transform"><Check className="w-4 h-4"/> រក្សាទុករូបភាព</button>
                      </div>
                   </div>
                ) : (
                   <>
                      <label className="relative flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-slate-300 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100 overflow-hidden group">
                         {editingLoc.image ? (
                            <React.Fragment>
                               <img src={editingLoc.image} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                               <div className="absolute inset-0 bg-black/50 flex items-center justify-center pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                  <span className="text-white font-bold px-3 py-1.5 rounded-lg text-[12px] flex gap-1 items-center bg-[#0F2B5C] border border-white/20 shadow-lg">
                                     <Edit3 className="w-4 h-4"/> ជ្រើសរើសរូបភាពថ្មី (Upload)
                                  </span>
                               </div>
                            </React.Fragment>
                         ) : (
                            <div className="text-slate-400 flex flex-col items-center"><ImageSvgIcon className="mb-1"/><span className="text-[11px] font-bold">Upload រូបភាព</span></div>
                         )}
                         <input
                           type="file"
                           accept="image/*"
                           className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                           onChange={e => {
                              if (e.target.files && e.target.files[0]) {
                                 const file = e.target.files[0];
                                 const reader = new FileReader();
                                 reader.onload = (event) => {
                                    const img = new Image();
                                    img.onload = () => {
                                       const canvas = document.createElement('canvas');
                                       let width = img.width;
                                       let height = img.height;
                                       const max = 800;
                                       if (width > height && width > max) { height *= max / width; width = max; }
                                       else if (height > max) { width *= max / height; height = max; }
                                       canvas.width = width;
                                       canvas.height = height;
                                       const ctx = canvas.getContext('2d');
                                       ctx.drawImage(img, 0, 0, width, height);
                                       setEditingLoc({...editingLoc, image: canvas.toDataURL('image/jpeg', 0.8)});
                                    };
                                    img.src = event.target.result;
                                 };
                                 reader.readAsDataURL(file);
                              }
                           }}
                         />
                      </label>
                      {editingLoc.image && (
                         <button 
                           type="button" 
                           onClick={initBlurEditor}
                           className="mt-2 w-full py-2.5 bg-slate-50 hover:bg-slate-100 text-sky-600 rounded-xl text-[12px] font-bold flex items-center justify-center gap-1.5 transition-colors border border-sky-200 active:scale-95 shadow-sm"
                         >
                           <Edit3 className="w-4 h-4" /> គូស Blur បិទបាំងភាពឯកជន (Draw to Blur)
                         </button>
                      )}
                      {editingLoc.originalImage && (
                         <button
                           type="button"
                           onClick={() => {
                             setBlurModeActive(false);
                             setEditingLoc({ ...editingLoc, image: editingLoc.originalImage });
                             showToast('បាន Restore រូបភាពដើមមកវិញ ✅');
                           }}
                           className="mt-2 w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-xl text-[12px] font-black flex items-center justify-center gap-1.5 transition-colors border border-amber-200 active:scale-95 shadow-sm"
                         >
                           <RefreshCw className="w-4 h-4" /> Restore Picture (រូបភាពដើម)
                         </button>
                      )}
                   </>
                )}
              </div>
              
              <div>
                 <label className="text-[11px] font-bold text-slate-500 block mb-1 uppercase">ការពណ៌នា</label>
                 <textarea value={editingLoc.desc || ''} onChange={e=>setEditingLoc({...editingLoc, desc: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-[14.5px] outline-none h-24 resize-none font-medium text-slate-800"></textarea>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
                 <div className="flex justify-between items-center gap-2 flex-wrap border-b border-slate-200 pb-2">
                    <label className="text-[11px] font-black text-slate-700 uppercase">ព័ត៌មានទំនាក់ទំនង</label>
                    <div className="flex items-center gap-1.5">
                       <button
                         type="button"
                         onClick={() => {
                           const currentList = Array.isArray(editingLoc.contacts) ? editingLoc.contacts : [];
                           const updated = [...currentList, { name: '', phones: [''] }];
                           setEditingLoc({ ...editingLoc, contacts: updated, _rawContacts: JSON.stringify(updated, null, 2), _jsonError: '' });
                         }}
                         className="text-[10px] font-black text-white bg-[#0F2B5C] px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-sm active:scale-95"
                       >
                         <Plus className="w-3.5 h-3.5" /> ថែមឈ្មោះ
                       </button>
                       <button
                         type="button"
                         onClick={() => setShowJsonContacts(v => !v)}
                         className="text-[10px] font-black text-slate-600 bg-white border border-slate-300 px-2 py-1 rounded-lg"
                       >
                         {showJsonContacts ? 'បិទ JSON' : 'JSON Editor'}
                       </button>
                    </div>
                 </div>

                 {!showJsonContacts ? (
                    <div className="space-y-3">
                       {(Array.isArray(editingLoc.contacts) ? editingLoc.contacts : []).map((contact, pIdx) => {
                          const phonesArr = Array.isArray(contact.phones) && contact.phones.length > 0
                            ? contact.phones
                            : (contact.phone ? String(contact.phone).split(/[\n,;/]+/).map(s => s.trim()).filter(Boolean) : ['']);
                          const updateContacts = (nextContacts) => {
                            setEditingLoc({
                              ...editingLoc,
                              contacts: nextContacts,
                              _rawContacts: JSON.stringify(nextContacts, null, 2),
                              _jsonError: ''
                            });
                          };
                          return (
                            <div key={pIdx} className="bg-white p-3 rounded-xl border border-slate-200 space-y-2.5 relative">
                               {(editingLoc.contacts || []).length > 1 && (
                                 <button
                                   type="button"
                                   onClick={() => {
                                     const next = [...(editingLoc.contacts || [])];
                                     next.splice(pIdx, 1);
                                     updateContacts(next);
                                   }}
                                   className="absolute top-2 right-2 text-rose-500 bg-rose-50 p-1.5 rounded-lg border border-rose-100"
                                 >
                                   <Trash2 className="w-3.5 h-3.5" />
                                 </button>
                               )}
                               <div className={(editingLoc.contacts || []).length > 1 ? 'pr-8' : ''}>
                                  <label className="text-[10px] font-black text-slate-500 block mb-1">ឈ្មោះ {pIdx + 1}</label>
                                  <input
                                    type="text"
                                    value={contact.name || ''}
                                    onChange={e => {
                                      const next = [...(editingLoc.contacts || [])];
                                      next[pIdx] = { ...next[pIdx], name: e.target.value, phones: phonesArr };
                                      updateContacts(next);
                                    }}
                                    placeholder="ឧ: រ៉ាមីត..."
                                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-[13px] font-bold text-slate-800 outline-none"
                                  />
                               </div>
                               <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 space-y-1.5">
                                  <div className="flex justify-between items-center">
                                     <span className="text-[10px] font-black text-slate-500">លេខទូរស័ព្ទ ({phonesArr.length})</span>
                                     <button
                                       type="button"
                                       onClick={() => {
                                         const next = [...(editingLoc.contacts || [])];
                                         next[pIdx] = { ...next[pIdx], phones: [...phonesArr, ''] };
                                         updateContacts(next);
                                       }}
                                       className="text-[9.5px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-0.5"
                                     >
                                       <Plus className="w-3 h-3" /> ថែមលេខ
                                     </button>
                                  </div>
                                  {phonesArr.map((ph, phIdx) => (
                                    <div key={phIdx} className="flex gap-1.5">
                                      <input
                                        type="tel"
                                        value={ph}
                                        onChange={e => {
                                          const nextPhones = [...phonesArr];
                                          nextPhones[phIdx] = e.target.value;
                                          const next = [...(editingLoc.contacts || [])];
                                          next[pIdx] = { ...next[pIdx], phones: nextPhones, phone: nextPhones[0] || '' };
                                          updateContacts(next);
                                        }}
                                        placeholder="លេខទូរស័ព្ទ..."
                                        className="flex-1 bg-white border border-slate-200 rounded-lg p-2 text-[13px] font-bold text-slate-800 outline-none"
                                      />
                                      {phonesArr.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const nextPhones = [...phonesArr];
                                            nextPhones.splice(phIdx, 1);
                                            const next = [...(editingLoc.contacts || [])];
                                            next[pIdx] = { ...next[pIdx], phones: nextPhones, phone: nextPhones[0] || '' };
                                            updateContacts(next);
                                          }}
                                          className="px-2 bg-rose-50 text-rose-500 border border-rose-100 rounded-lg"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  ))}
                               </div>
                            </div>
                          );
                       })}
                    </div>
                 ) : (
                    <div>
                       {editingLoc._jsonError && <span className="text-[10px] font-black text-rose-500 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded block mb-1">{editingLoc._jsonError}</span>}
                       <textarea 
                          value={editingLoc._rawContacts ?? ''} 
                          onChange={e => {
                             const val = e.target.value;
                             let err = '';
                             let parsed = editingLoc.contacts;
                             try {
                                parsed = JSON.parse(val);
                             } catch(error) {
                                err = '⚠️ ទម្រង់ JSON មិនត្រឹមត្រូវ';
                             }
                             setEditingLoc({
                                ...editingLoc, 
                                _rawContacts: val, 
                                contacts: parsed,
                                _jsonError: err
                             });
                          }} 
                          className="w-full bg-[#1e1e1e] text-[#d4d4d4] border border-slate-700 rounded-xl p-3 text-[13px] font-mono h-48 outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-sky-500/20"
                          spellCheck="false"
                       ></textarea>
                    </div>
                 )}
              </div>
            </div>

            <div className="p-3 border-t border-slate-100 shrink-0 bg-slate-50 flex gap-2">
                <button onClick={() => { setEditingLoc(null); setBlurModeActive(false); setShowJsonContacts(false); }} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold text-[13px] active:scale-95 transition-all border border-slate-200">បោះបង់</button>
                <button onClick={async () => {
                   if (editingLoc._jsonError) {
                      return showToast('ទម្រង់ JSON មិនត្រឹមត្រូវ សូមពិនិត្យម្តងទៀត!', 'error');
                   }
                   const cleanContacts = (Array.isArray(editingLoc.contacts) ? editingLoc.contacts : []).map(c => {
                      const phs = Array.isArray(c?.phones)
                        ? c.phones.map(p => safeStr(p).trim()).filter(Boolean)
                        : (c?.phone ? String(c.phone).split(/[\n,;/]+/).map(p => p.trim()).filter(Boolean) : []);
                      return {
                         name: safeStr(c?.name || c?.role).trim(),
                         phones: phs,
                         phone: phs[0] || ''
                      };
                   }).filter(c => c.name || c.phones.length > 0);
                   const firstPhone = cleanContacts[0]?.phones?.[0] || '';
                   const firstRole = cleanContacts[0]?.name || '';
                   const preservedOriginalImage = editingLoc.originalImage || editingLoc.image || '';
                   if (db) {
                      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_admin_data', editingLoc.id), {
                         title: editingLoc.title,
                         category: editingLoc.category,
                         district: editingLoc.district,
                         commune: editingLoc.commune,
                         village: editingLoc.village,
                         image: editingLoc.image,
                         originalImage: preservedOriginalImage,
                         desc: editingLoc.desc,
                         contacts: cleanContacts,
                         role: firstRole,
                         phone: firstPhone
                      }).catch(()=>{});
                      if (typeof setLocations === 'function') {
                         setLocations(prev => (prev || []).map(l => l && l.id === editingLoc.id ? {
                            ...l,
                            title: editingLoc.title,
                            category: editingLoc.category,
                            district: editingLoc.district,
                            commune: editingLoc.commune,
                            village: editingLoc.village,
                            image: editingLoc.image,
                            originalImage: preservedOriginalImage,
                            desc: editingLoc.desc,
                            contacts: cleanContacts,
                            role: firstRole,
                            phone: firstPhone
                         } : l));
                      }
                      showToast('បានរក្សាទុកការកែប្រែដោយជោគជ័យ ✅');
                   }
                   setEditingLoc(null);
                   setShowJsonContacts(false);
                }} className="flex-1 py-3 bg-[#0F2B5C] text-white rounded-xl font-black text-[13px] shadow-md active:scale-95 transition-all">រក្សាទុក</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-[#0F2B5C] text-white p-4 rounded-[16px] shadow-sm shrink-0">
        <div>
           <div className="flex items-center gap-2">
              <button onClick={() => setCurrentView('home')} className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg"><ArrowLeft className="w-4 h-4 text-white" /></button>
              <h1 className="text-[13px] md:text-[14px] font-black flex items-center gap-1.5"><ShieldCheck className="w-5 h-5 text-[#38BDF8]"/> Firebase Admin Panel</h1>
           </div>
           <p className="text-[9px] text-sky-200 mt-1 pl-8 font-bold uppercase tracking-wider">ប្រព័ន្ធគ្រប់គ្រងទិន្នន័យផ្លូវការ</p>
        </div>
        <button onClick={handleAdminLogout} className="mt-2.5 sm:mt-0 px-3 py-1.5 bg-white/10 hover:bg-rose-600 rounded-lg text-[10px] font-black flex items-center gap-1"><LogOut className="w-3.5 h-3.5"/> ចាកចេញ</button>
      </div>

      <div className="flex w-full gap-2 overflow-x-auto hide-scrollbar pb-2 pt-1 touch-pan-x scroll-smooth">
        {[
          {id: 'user_activity', label: 'តាមដាន & Alerts'},
          {id: 'report_edit', label: 'កែរបាយការណ៍'},
          {id: 'data', label: 'ទិន្នន័យ & ទីតាំង'},
          {id: 'send_msg', label: 'ផ្ញើសារ'},
          {id: 'live_map', label: 'ផែនទីអ្នកប្រើ (Live)'},
          {id: 'users', label: 'គ្រប់គ្រងសមាជិក'},
          {id: 'how_to', label: 'គ្រប់គ្រង របៀបប្រើប្រាស់'},
          {id: 'appeals', label: 'សំណើសម្រុះសម្រួល'},
          {id: 'approvals', label: 'អនុម័តសំណើរ'},
          {id: 'security', label: 'Security & Logs'},
          {id: 'settings', label: 'Settings'}
        ].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} className={`shrink-0 px-3.5 py-2 rounded-lg text-[11px] font-black whitespace-nowrap transition-colors shadow-sm ${activeTab === t.id ? 'bg-[#0F2B5C] text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>{t.label}</button>
        ))}
      </div>

      <div className="min-h-[300px]">
          {activeTab === 'user_activity' && (() => {
             const visibleActivities = (activityLogs || []).filter(a => a && !a.archived);
             const archivedActivities = (activityLogs || []).filter(a => a && a.archived);

             const handleRestoreActivityLogs = async () => {
                if (!db) return showToast('Offline Sandbox Mode', 'error');
                setIsRestoringActivity(true);
                let restoredCount = 0;
                try {
                   // 1. ស្តារ Logs ដែលត្រូវបានលាក់ (archived) មកវិញ
                   for (const arch of archivedActivities) {
                      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_activity_logs', arch.id), { archived: false }).catch(() => {});
                      restoredCount++;
                   }

                   // 2. ស្តារឈ្មោះសមាជិកដែលបានចុះឈ្មោះ និងទីតាំងចុងក្រោយពី user_data (usersList)
                   const existingNewUserIds = new Set(
                      (activityLogs || []).filter(a => a && a.category === 'new_user' && !a.archived).map(a => a.userId)
                   );
                   const registeredMembers = (usersList || []).filter(u => u && u.id && u.id !== 'admin_ramit_fixed_uid' && u.username && u.username !== 'ភ្ញៀវ');
                   for (const u of registeredMembers) {
                      if (!existingNewUserIds.has(u.id)) {
                         await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_activity_logs'), {
                            category: 'new_user',
                            actionType: 'ចុះឈ្មោះថ្មី',
                            targetTitle: 'ចូលប្រើប្រាស់ Web App (បានស្តារមកវិញ)',
                            userId: u.id,
                            userName: u.username,
                            device: 'Saved Profile',
                            coords: u.lastLocation || null,
                            timestamp: u.timestamp || u.lastActive || Date.now(),
                            archived: false
                         }).catch(() => {});
                         restoredCount++;
                      }
                   }

                   // 3. ស្តារសារ Alert ដែលនៅសល់ក្នុងប្រអប់កណ្តឹង (user_notifications)
                   const existingKeys = new Set(
                      (activityLogs || []).filter(a => a && !a.archived).map(a => `${a.timestamp}_${a.userName}`)
                   );
                   const adminAlerts = (notifications || []).filter(n => n && n.targetId === 'admin_ramit_fixed_uid' && safeStr(n.title).startsWith('🔔'));
                   for (const n of adminAlerts) {
                      const rawTitle = safeStr(n.title).replace(/^🔔\s*/, '');
                      const parts = rawTitle.split(':');
                      const uName = (parts[0] || 'សមាជិក').trim();
                      const actType = (parts.slice(1).join(':') || 'សកម្មភាព').trim();
                      const key = `${n.timestamp}_${uName}`;
                      if (!existingKeys.has(key)) {
                         let cat = 'view_nav';
                         if (actType.includes('Call')) cat = 'action_call';
                         else if (actType.includes('មើលទិន្នន័យ')) cat = 'action_view';
                         else if (actType.includes('ផែនទី') || actType.includes('ទីតាំងខ្ញុំ')) cat = 'action_map';
                         await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'user_activity_logs'), {
                            category: cat,
                            actionType: actType,
                            targetTitle: safeStr(n.msg),
                            userId: 'restored_from_notif',
                            userName: uName,
                            device: 'ស្តារពីប្រអប់សារកណ្តឹង',
                            coords: null,
                            timestamp: n.timestamp || Date.now(),
                            archived: false
                         }).catch(() => {});
                         existingKeys.add(key);
                         restoredCount++;
                      }
                   }

                   if (restoredCount > 0) {
                      showToast(`បានស្តារទិន្នន័យចំនួន ${restoredCount} ត្រឡប់មកវិញជោគជ័យ ✅`, 'success', 4500);
                   } else {
                      showToast('គ្មានទិន្នន័យបន្ថែមសម្រាប់ស្តារទេ (ទិន្នន័យដែលនៅសល់មានពេញអស់ហើយ)', 'info', 4000);
                   }
                } catch (e) {
                   showToast('មានបញ្ហាក្នុងការស្តារទិន្នន័យ', 'error');
                }
                setIsRestoringActivity(false);
             };

             return (
             <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4 animate-in fade-in">
                 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
                     <div>
                        <h3 className="font-black text-[13.5px] text-[#0F2B5C] flex items-center gap-1.5">
                           <ShieldAlert className="w-4.5 h-4.5 text-sky-500" /> ការតាមដានសកម្មភាពអ្នកប្រើប្រាស់ & Alerts
                        </h3>
                        <p className="text-[10px] text-slate-500 font-bold mt-0.5">តាមដាន និង Alert រាល់សកម្មភាពទាំងអស់របស់ User (ចូលកម្មវិធី, Call, ចុចមើលទិន្នន័យ, មើលផែនទី, ស្វែងរក, Pin ។ល។)</p>
                     </div>
                     <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                        <button
                           onClick={handleRestoreActivityLogs}
                           disabled={isRestoringActivity}
                           className="text-[10px] bg-sky-50 hover:bg-sky-100 text-[#0F2B5C] border border-sky-200 px-2.5 py-1.5 rounded-lg font-black flex items-center gap-1 shrink-0 active:scale-95 transition"
                        >
                           {isRestoringActivity ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <RefreshCw className="w-3.5 h-3.5 text-sky-600"/>} ស្តារទិន្នន័យមកវិញ
                        </button>
                        {visibleActivities.length > 0 && (
                           <button
                              onClick={() => openConfirm('សម្អាត Logs', 'កំណត់ត្រានឹងត្រូវរក្សាទុកក្នុងប្រព័ន្ធ (អាចចុច "ស្តារទិន្នន័យមកវិញ" ពេលក្រោយបាន)។ តើអ្នកចង់សម្អាតមែនទេ?', async () => {
                                 if (!db) return;
                                 for (const lg of visibleActivities) {
                                    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_activity_logs', lg.id), { archived: true }).catch(() => {});
                                 }
                                 showToast('បានសម្អាតកំណត់ត្រាសកម្មភាពរួចរាល់ (អាចស្តារមកវិញបាន) ✅');
                              })}
                              className="text-[10px] bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 px-2.5 py-1.5 rounded-lg font-black flex items-center gap-1 shrink-0"
                           >
                              <Trash2 className="w-3.5 h-3.5"/> សម្អាត Logs
                           </button>
                        )}
                     </div>
                 </div>

                 <div className="flex bg-slate-100 p-1 rounded-xl">
                    <button 
                       onClick={() => setActivitySubTab('registrations')} 
                       className={`flex-1 py-2 rounded-lg text-[11.5px] font-black transition-all ${activitySubTab === 'registrations' ? 'bg-[#0F2B5C] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200'}`}
                    >
                       👥 ១. អ្នកចុះឈ្មោះថ្មី ({visibleActivities.filter(a => a.category === 'new_user').length})
                    </button>
                    <button 
                       onClick={() => setActivitySubTab('actions')} 
                       className={`flex-1 py-2 rounded-lg text-[11.5px] font-black transition-all ${activitySubTab === 'actions' ? 'bg-[#0F2B5C] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200'}`}
                    >
                       🔔 ២. សកម្មភាពទាំងអស់ ({visibleActivities.filter(a => a.category !== 'new_user').length})
                    </button>
                 </div>

                 {activitySubTab === 'registrations' ? (
                    <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1 hide-scrollbar">
                       {visibleActivities.filter(a => a.category === 'new_user').length === 0 ? (
                          <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400 font-bold text-[11px] space-y-2">
                             <p>មិនទាន់មានអ្នកចុះឈ្មោះថ្មីទេ</p>
                             <button onClick={handleRestoreActivityLogs} className="px-3 py-1.5 bg-[#0F2B5C] text-white rounded-lg text-[10.5px] font-black inline-flex items-center gap-1">
                                <RefreshCw className="w-3 h-3"/> ទាញឈ្មោះសមាជិកមកវិញ
                             </button>
                          </div>
                       ) : (
                          visibleActivities.filter(a => a.category === 'new_user').map(log => (
                             <div key={log.id} className="p-3 bg-sky-50/60 rounded-xl border border-sky-100 flex justify-between items-center gap-3">
                                <div>
                                   <div className="flex items-center gap-2">
                                      <span className="font-black text-[13px] text-[#0F2B5C]">👤 {safeStr(log.userName)}</span>
                                      <span className="text-[9px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-black">សមាជិកថ្មី</span>
                                   </div>
                                   <p className="text-[10px] text-slate-500 font-medium mt-0.5">ឧបករណ៍: {safeStr(log.device)}</p>
                                   <span className="text-[9px] text-slate-400 block mt-1">{new Date(log.timestamp).toLocaleString()}</span>
                                </div>
                                {log.coords && log.coords.lat && log.coords.lng && (
                                   <a 
                                      href={`https://www.google.com/maps?q=${log.coords.lat},${log.coords.lng}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-3 py-1.5 bg-[#0F2B5C] text-white text-[11px] font-black rounded-lg shadow-sm hover:bg-sky-900 active:scale-95 transition flex items-center gap-1 shrink-0"
                                   >
                                      <MapPin className="w-3.5 h-3.5 text-[#38BDF8]"/> តាមដាន
                                   </a>
                                )}
                             </div>
                          ))
                       )}
                    </div>
                 ) : (
                    <div className="space-y-2.5">
                       <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-1">
                          {[
                            { id: 'all', label: 'ទាំងអស់' },
                            { id: 'action_call', label: '📞 Call' },
                            { id: 'action_view', label: '👁️ មើលទិន្នន័យ' },
                            { id: 'action_map', label: '📍 មើលផែនទី' },
                            { id: 'other', label: '📱 ចូលកម្មវិធី / ផ្សេងៗ' }
                          ].map(f => (
                            <button
                              key={f.id}
                              onClick={() => setActivityFilter(f.id)}
                              className={`px-3 py-1.5 rounded-lg text-[10.5px] font-black whitespace-nowrap border transition-all ${activityFilter === f.id ? 'bg-[#0F2B5C] text-white border-[#0F2B5C]' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`}
                            >
                              {f.label}
                            </button>
                          ))}
                       </div>
                       <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1 hide-scrollbar">
                          {(() => {
                             const nonRegLogs = visibleActivities.filter(a => a.category !== 'new_user');
                             const filteredLogs = nonRegLogs.filter(a => {
                                if (activityFilter === 'all') return true;
                                if (activityFilter === 'other') return !['action_call', 'action_view', 'action_map'].includes(a.category);
                                return a.category === activityFilter;
                             });
                             if (filteredLogs.length === 0) {
                                return (
                                   <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400 font-bold text-[11px] space-y-2">
                                      <p>មិនទាន់មានសកម្មភាពប្រើប្រាស់ក្នុងប្រភេទនេះទេ</p>
                                      {archivedActivities.length > 0 && (
                                        <button onClick={handleRestoreActivityLogs} className="px-3 py-1.5 bg-[#0F2B5C] text-white rounded-lg text-[10.5px] font-black inline-flex items-center gap-1">
                                           <RefreshCw className="w-3 h-3"/> ស្តារទិន្នន័យដែលបានលុប ({archivedActivities.length})
                                        </button>
                                      )}
                                   </div>
                                );
                             }
                             return filteredLogs.map(log => (
                                <div key={log.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center gap-3 hover:bg-white transition">
                                   <div className="flex-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                         <span className="font-black text-[12.5px] text-slate-800">👤 {safeStr(log.userName)}</span>
                                         <span className={`text-[9.5px] px-2 py-0.5 rounded font-black ${log.actionType?.includes('Call') ? 'bg-emerald-100 text-emerald-800' : log.category === 'action_map' ? 'bg-amber-100 text-amber-800' : log.category === 'action_view' ? 'bg-indigo-100 text-indigo-800' : 'bg-sky-100 text-sky-800'}`}>
                                            {safeStr(log.actionType)}
                                         </span>
                                      </div>
                                      <p className="text-[11px] text-slate-600 font-bold mt-1">
                                         គោលដៅ: <span className="text-[#0F2B5C]">{safeStr(log.targetTitle)}</span>
                                         {log.targetPhone && <span className="ml-2 font-mono text-sky-600">({safeStr(log.targetPhone)})</span>}
                                      </p>
                                      <span className="text-[9px] text-slate-400 block mt-1">{new Date(log.timestamp).toLocaleString()}</span>
                                   </div>
                                   {log.coords && log.coords.lat && log.coords.lng && (
                                      <a 
                                         href={`https://www.google.com/maps?q=${log.coords.lat},${log.coords.lng}`}
                                         target="_blank"
                                         rel="noreferrer"
                                         className="px-3 py-1.5 bg-emerald-600 text-white text-[11px] font-black rounded-lg shadow-sm hover:bg-emerald-700 active:scale-95 transition flex items-center gap-1 shrink-0"
                                      >
                                         <MapPin className="w-3.5 h-3.5"/> តាមដាន
                                      </a>
                                   )}
                                </div>
                             ));
                          })()}
                       </div>
                    </div>
                 )}
             </div>
             );
          })()}
        {activeTab === 'send_msg' && (
  <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-3 animate-in fade-in">
    <h3 className="font-black text-[12.5px] border-l-4 border-[#38BDF8] pl-2 text-[#0F2B5C]">ផ្ញើសារ</h3>
    <div className="flex bg-slate-100 p-1 rounded-xl">
      {[['all', 'All User'], ['select', 'Select']].map(([k, label]) => (
        <button key={k} onClick={() => setSendMode(k)} className={`flex-1 py-2 rounded-lg text-[12px] font-black ${sendMode === k ? 'bg-[#0F2B5C] text-white' : 'text-slate-500'}`}>{label}</button>
      ))}
    </div>
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={msgUserSearch}
          onChange={e => {
            setMsgUserSearch(e.target.value);
            if (e.target.value.trim() && sendMode !== 'select') setSendMode('select');
          }}
          placeholder="វាយឈ្មោះសមាជិកដើម្បីស្វែងរក..."
          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-8 text-[12.5px] font-bold text-slate-800 outline-none focus:border-[#38BDF8]"
        />
        {msgUserSearch && (
          <button
            type="button"
            onClick={() => setMsgUserSearch('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => setSendMode('select')}
        className="px-3.5 py-2 bg-[#0F2B5C] hover:bg-[#1e3a8a] text-white rounded-xl text-[12px] font-black flex items-center gap-1.5 shadow-sm active:scale-95 transition shrink-0"
      >
        <Search className="w-3.5 h-3.5 text-[#38BDF8]" /> ស្វែងរក
      </button>
    </div>
    {sendMode === 'select' && (() => {
      const q = msgUserSearch.trim().toLowerCase();
      const filteredTargets = (usersList || []).filter(u =>
        u && u.id !== 'admin_ramit_fixed_uid' && u.username && u.username !== 'ភ្ញៀវ' &&
        (!q || safeStr(u.username).toLowerCase().includes(q))
      );
      return (
        <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
          {filteredTargets.length === 0 ? (
            <p className="p-4 text-center text-[11.5px] font-bold text-slate-400">
              {q ? `រកមិនឃើញឈ្មោះ "${msgUserSearch.trim()}" ទេ` : 'គ្មានឈ្មោះសមាជិកទេ'}
            </p>
          ) : (
            filteredTargets.map(u => (
              <label key={u.id} className="flex items-center gap-2.5 p-2.5 cursor-pointer hover:bg-slate-50">
                <input type="checkbox" checked={selectedMsgTargets.includes(u.id)}
                  onChange={e => setSelectedMsgTargets(e.target.checked ? [...selectedMsgTargets, u.id] : selectedMsgTargets.filter(x => x !== u.id))} />
                <span className="text-[12.5px] font-bold text-slate-700">{safeStr(u.username)}</span>
              </label>
            ))
          )}
        </div>
      );
    })()}
    <textarea value={broadcastMessage} onChange={e => setBroadcastMessage(e.target.value)} placeholder="សរសេរសារនៅទីនេះ..." className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-[14px] h-28 resize-none font-medium" />
    <button onClick={handleSendAdminMessage} className="w-full btn-gradient py-3 rounded-xl font-black text-[13px]">ផ្ញើសារ</button>
  </div>
)}
          {activeTab === 'users' && (
             <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4 animate-in fade-in duration-200">
                 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
                     <div>
                        <h3 className="font-black text-[13px] text-[#0F2B5C] flex items-center gap-1.5"><User className="w-4.5 h-4.5 text-[#38BDF8]"/> ការគ្រប់គ្រងគណនី និងអ្នកប្រើប្រាស់</h3>
                        <p className="text-[10px] text-slate-500 font-bold mt-1">រាល់សកម្មភាពមានដូចជា ប្លុក លុប ឬព្រមានសមាជិក</p>
   <div className="flex flex-wrap gap-2 mt-2">
      <span className="text-[11px] font-black text-[#0F2B5C] bg-white border border-slate-200 px-2.5 py-1 rounded-lg">👥 សមាជិកដែលបានចុះឈ្មោះ: {registeredUsers.length} នាក់</span>
      <span className="text-[11px] font-black text-emerald-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg">🟢 កំពុង Online: {onlineNow} នាក់</span>
   </div>

                     </div>
                     <div className="flex gap-2 w-full sm:w-auto flex-wrap">
                        <button onClick={handleDownloadData} className="flex-1 sm:flex-none text-[10px] bg-[#0F2B5C] hover:bg-[#1e3a8a] text-white border border-[#0F2B5C] px-3 py-2 rounded-lg font-black flex justify-center items-center gap-1 shadow-sm transition-colors">
                           <Download className="w-3.5 h-3.5"/> Download ទិន្នន័យ
                        </button>
                        <button onClick={handleSaveToUSB} className="flex-1 sm:flex-none text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600 px-3 py-2 rounded-lg font-black flex justify-center items-center gap-1 shadow-sm transition-colors">
                           <Save className="w-3.5 h-3.5"/> បញ្ចូលទៅ Flash USB
                        </button>
                        <button onClick={handleWipeAllUsers} className="flex-1 sm:flex-none text-[10px] bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 px-3 py-2 rounded-lg font-black flex justify-center items-center gap-1 shadow-sm transition-colors">
                           <Trash2 className="w-3.5 h-3.5"/> លុប User ទាំងអស់ចោល
                        </button>
                        {selectedUsersForDelete.length > 0 && (
                           <button onClick={handleBulkDeleteUsers} className="flex-1 sm:flex-none text-[10px] bg-amber-50 hover:bg-amber-100 text-amber-600 border border-amber-200 px-3 py-2 rounded-lg font-black flex justify-center items-center gap-1 shadow-sm transition-colors">
                              <Trash2 className="w-3.5 h-3.5"/> លុបអ្នករើស ({selectedUsersForDelete.length})
                           </button>
                        )}
                     </div>
                 </div>

                 <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                       type="text" 
                       placeholder="ស្វែងរកតាមឈ្មោះ ឬ UID..." 
                       value={userSearchQuery}
                       onChange={e => setUserSearchQuery(e.target.value)}
                       className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-3 outline-none text-[12.5px] font-bold"
                    />
                 </div>

                 <div className="overflow-x-auto border border-slate-200 rounded-xl hidden md:block">
                     <table className="w-full text-left text-[12px]">
                         <thead className="bg-[#0F2B5C] text-white">
                             <tr>
                                 <th className="p-3 w-10 text-center">
                                    <input 
                                       type="checkbox" 
                                       onChange={(e) => {
                                          if (e.target.checked) setSelectedUsersForDelete(searchedUsersList.map(u => u.id));
                                          else setSelectedUsersForDelete([]);
                                       }}
                                       checked={searchedUsersList.length > 0 && selectedUsersForDelete.length === searchedUsersList.length}
                                       className="rounded text-[#38BDF8] focus:ring-[#38BDF8] cursor-pointer"
                                    />
                                 </th>
                                 <th className="p-3 font-bold uppercase tracking-wider">សមាជិក</th>
                                 <th className="p-3 font-bold uppercase tracking-wider">Online / Active</th>
                                 <th className="p-3 font-bold uppercase tracking-wider text-center">ស្ថានភាព</th>
                                 <th className="p-3 font-bold uppercase tracking-wider text-right">សកម្មភាព (Actions)</th>
                             </tr>
                         </thead>
                         <tbody className="divide-y divide-slate-100 bg-white">
                             {searchedUsersList.length === 0 ? (
                                 <tr><td colSpan="5" className="text-center p-8 text-slate-400 font-bold">គ្មានទិន្នន័យ</td></tr>
                             ) : searchedUsersList.map(u => {
                                 const isOnline = (Date.now() - (u.lastActive || 0)) < 120000;
                                 return (
                                 <tr key={u.id} className="hover:bg-slate-50 transition-colors group">
                                     <td className="p-3 text-center">
                                        <input 
                                           type="checkbox" 
                                           checked={selectedUsersForDelete.includes(u.id)}
                                           onChange={(e) => {
                                              if (e.target.checked) setSelectedUsersForDelete([...selectedUsersForDelete, u.id]);
                                              else setSelectedUsersForDelete(selectedUsersForDelete.filter(id => id !== u.id));
                                           }}
                                           className="rounded border-slate-300 text-[#38BDF8] focus:ring-[#38BDF8] cursor-pointer"
                                        />
                                     </td>
                                     <td className="p-3 flex items-center gap-3">
                                         <img src={u.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'} className="w-10 h-10 rounded-full border border-slate-200 object-cover bg-white" alt="avatar"/>
                                         <div>
                                             <div className="font-black text-[#0F2B5C] text-[13px]">{safeStr(u.username)}</div>
                                             <div className="text-[9.5px] text-slate-400 font-mono mt-0.5">UID: {u.id.substring(0, 15)}...</div>
                                         </div>
                                     </td>
                                     <td className="p-3">
                                         <div className="flex items-center gap-1.5">
                                            <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></div>
                                            <span className="text-slate-600 font-bold text-[11px]">{isOnline ? 'Online' : 'Offline'}</span>
                                         </div>
                                     </td>
                                     <td className="p-3 text-center">
                                         <span className={`px-2 py-1 rounded-md text-[10px] font-black ${u.isBanned ? 'bg-rose-100 text-rose-600 border border-rose-200' : (u.warnings > 0 ? 'bg-amber-100 text-amber-600 border border-amber-200' : 'bg-emerald-100 text-emerald-600 border border-emerald-200')}`}>
                                             {u.isBanned ? 'Blocked 🚫' : (u.warnings > 0 ? `ព្រមាន (${u.warnings}) ⚠️` : 'ធម្មតា ✅')}
                                         </span>
                                     </td>
                                     <td className="p-3 text-right">
                                         <div className="flex justify-end gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                                             <button onClick={() => handleWarnUser(u)} title="ព្រមាន (Warn)" className="w-8 h-8 rounded-lg bg-amber-50 text-amber-500 hover:bg-amber-100 border border-amber-200 flex items-center justify-center transition-colors"><AlertOctagon className="w-4 h-4"/></button>
                                             <button onClick={() => handleBanUser(u)} title="Block (Device Ban)" className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-rose-500 border border-slate-300 flex items-center justify-center transition-colors"><ShieldAlert className="w-4 h-4"/></button>
                                             <button onClick={() => handleForceLogoutUser(u)} title="បណ្តេញចេញ (Force Logout)" className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-500 hover:bg-indigo-100 border border-indigo-200 flex items-center justify-center transition-colors"><LogOut className="w-4 h-4"/></button>
                                             <button onClick={() => handleDeleteTrollUser(u)} title="លុបគណនី (Delete User)" className="w-8 h-8 rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-100 border border-rose-200 flex items-center justify-center transition-colors"><Trash2 className="w-4 h-4"/></button>
                                         </div>
                                     </td>
                                 </tr>
                             )})}
                         </tbody>
                     </table>
                 </div>

                 {/* Mobile View for Users List */}
                 <div className="md:hidden space-y-3 max-h-[500px] overflow-y-auto hide-scrollbar">
                     {searchedUsersList.length === 0 ? (
                         <div className="text-center p-8 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-slate-400 font-bold text-[11px]">គ្មានទិន្នន័យ</div>
                     ) : searchedUsersList.map(u => {
                         const isOnline = (Date.now() - (u.lastActive || 0)) < 120000;
                         return (
                         <div key={u.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-3 relative">
                             <div className="absolute top-3 right-3 flex items-center gap-1.5">
                                 <span className={`px-2 py-0.5 rounded text-[9px] font-black ${u.isBanned ? 'bg-rose-100 text-rose-600 border border-rose-200' : (u.warnings > 0 ? 'bg-amber-100 text-amber-600 border border-amber-200' : 'bg-emerald-100 text-emerald-600 border border-emerald-200')}`}>
                                     {u.isBanned ? 'Blocked 🚫' : (u.warnings > 0 ? `ព្រមាន (${u.warnings}) ⚠️` : 'ធម្មតា ✅')}
                                 </span>
                                 <input 
                                    type="checkbox" 
                                    checked={selectedUsersForDelete.includes(u.id)}
                                    onChange={(e) => {
                                       if (e.target.checked) setSelectedUsersForDelete([...selectedUsersForDelete, u.id]);
                                       else setSelectedUsersForDelete(selectedUsersForDelete.filter(id => id !== u.id));
                                    }}
                                    className="rounded border-slate-300 text-[#38BDF8] focus:ring-[#38BDF8]"
                                 />
                             </div>
                             
                             <div className="flex items-start gap-3 w-[80%]">
                                 <div className="relative">
                                    <img src={u.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'} className="w-12 h-12 rounded-full border border-slate-200 object-cover bg-white" alt="avatar"/>
                                    <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
                                 </div>
                                 <div>
                                     <div className="font-black text-[#0F2B5C] text-[13px]">{safeStr(u.username)}</div>
                                     <div className="text-[10px] text-slate-500 font-medium mt-0.5">UID: {u.id.substring(0, 10)}...</div>
                                 </div>
                             </div>

                             <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                                 <span className="text-[10px] font-bold text-slate-600">សកម្មភាព:</span>
                                 <div className="flex justify-end gap-2">
                                     <button onClick={() => handleWarnUser(u)} className="p-1.5 rounded bg-amber-50 text-amber-500 border border-amber-200"><AlertOctagon className="w-3.5 h-3.5"/></button>
                                     <button onClick={() => handleBanUser(u)} className="p-1.5 rounded bg-slate-100 text-slate-600 border border-slate-300"><ShieldAlert className="w-3.5 h-3.5"/></button>
                                     <button onClick={() => handleForceLogoutUser(u)} className="p-1.5 rounded bg-indigo-50 text-indigo-500 border border-indigo-200"><LogOut className="w-3.5 h-3.5"/></button>
                                     <button onClick={() => handleDeleteTrollUser(u)} className="p-1.5 rounded bg-rose-50 text-rose-500 border border-rose-200"><Trash2 className="w-3.5 h-3.5"/></button>
                                 </div>
                             </div>
                         </div>
                     )})}
                 </div>
             </div>
          )}

          {activeTab === 'report_edit' && <ReportEditor db={db} appId={appId} authReady={authReady} showToast={showToast} />}
          {activeTab === 'live_map' && (
             <div className="bg-slate-900 p-4 rounded-xl shadow-[0_0_30px_rgba(0,0,0,0.1)] border border-slate-800 animate-in fade-in duration-200">
                 <AdminLiveTrackerMap usersList={usersList} />
             </div>
          )}

          {activeTab === 'how_to' && (
             <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4 animate-in fade-in duration-200">
                <div className="flex flex-wrap justify-between items-center gap-2 mb-3 border-l-4 border-emerald-500 pl-2">
                   <h3 className="font-black text-[12.5px] text-[#0F2B5C]">គ្រប់គ្រង របៀបប្រើប្រាស់ Web App</h3>
                   <div className="flex items-center gap-1.5">
                       <button
                          type="button"
                          onClick={() => loadHowToFromDb(true)}
                          disabled={howToLoading}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg text-[11px] font-black shadow-sm transition-colors flex items-center gap-1 disabled:opacity-60"
                       >
                          <RefreshCw className={`w-3.5 h-3.5 ${howToLoading ? 'animate-spin' : ''}`} /> ទាញឡើងវិញ
                       </button>
                       <button
                          type="button"
                          disabled={isSavingHowTo || (howToLoading && !howToLoaded && (!howToData.guides || howToData.guides.length === 0))}
                          onClick={async () => {
                              if (!db) return showToast('Offline Sandbox Mode', 'error');
                              if (!howToLoaded && (!howToData.guides || howToData.guides.length === 0) && !howToData.videoUrl) {
                                  return showToast('កំពុងទាញយកទិន្នន័យ សូមរង់ចាំបន្តិច...', 'error');
                              }
                              setIsSavingHowTo(true);
                              try {
                                  await ensureFirebaseAuth();
                                  const payload = normalizeHowToPayload(howToData);
                                  await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'how_to_use'), payload);
                                  try { localStorage.setItem('tp_cache_how_to_use', JSON.stringify(payload)); } catch(e) {}
                                  howToDirtyRef.current = false;
                                  showToast('រក្សាទុករួចរាល់ ✅', 'success');
                              } catch (err) {
                                  showToast('មិនអាចរក្សាទុកបានទេ: ' + (err?.message || 'Error'), 'error');
                              } finally {
                                  setIsSavingHowTo(false);
                              }
                          }}
                          className="bg-[#10b981] hover:bg-emerald-600 text-white px-4 py-1.5 rounded-lg text-[11px] font-black shadow-sm transition-colors disabled:opacity-60"
                       >
                          {isSavingHowTo ? 'កំពុងរក្សាទុក...' : 'រក្សាទុក (Save)'}
                       </button>
                   </div>
                </div>

                {howToError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-rose-700">
                        <span>មានបញ្ហាក្នុងការទាញទិន្នន័យ: {howToError}</span>
                        <button type="button" onClick={() => loadHowToFromDb(true)} className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[10px] font-black">ព្យាយាមម្តងទៀត</button>
                    </div>
                )}

                {howToLoading && (!howToData.guides || howToData.guides.length === 0) && !howToData.videoUrl ? (
                    <div className="py-8 flex flex-col items-center justify-center text-slate-500 text-[12px] font-bold gap-2 bg-slate-50 rounded-xl border border-slate-200">
                        <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
                        <span>កំពុងទាញយកទិន្នន័យពី Database...</span>
                    </div>
                ) : (
                <div className="space-y-4">
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <div className="flex justify-between items-center mb-2">
                           <h4 className="font-bold text-[12px] text-slate-800">ផ្នែកទី១: ការណែនាំ (Guides - {(howToData.guides || []).length})</h4>
                           <button onClick={() => {
                               howToDirtyRef.current = true;
                               setHowToData({...howToData, guides: [...(howToData.guides || []), {title: '', text: '', image: ''}]});
                           }} className="bg-[#38BDF8] hover:bg-sky-500 text-white px-2.5 py-1 rounded-lg text-[11px] font-black shadow-sm flex items-center gap-1 transition-colors">
                              <Plus className="w-3.5 h-3.5"/> បន្ថែម (Add)
                           </button>
                        </div>
                        <div className="space-y-3">
                            {howToData.guides && howToData.guides.map((g, idx) => (
                                <div key={idx} className="p-3 bg-white border border-slate-200 rounded-lg shadow-sm relative">
                                    <button onClick={() => {
                                        howToDirtyRef.current = true;
                                        const newGuides = [...howToData.guides];
                                        newGuides.splice(idx, 1);
                                        setHowToData({...howToData, guides: newGuides});
                                    }} className="absolute top-2 right-2 text-rose-500 p-1 bg-rose-50 rounded-md hover:bg-rose-100 transition-colors"><Trash2 className="w-3.5 h-3.5"/></button>
                                    
                                    <div className="space-y-2 mr-6">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">ចំណងជើងទី {idx + 1}</label>
                                            <input type="text" value={g.title || ''} onChange={e => {
                                                howToDirtyRef.current = true;
                                                const newGuides = [...howToData.guides];
                                                newGuides[idx] = { ...newGuides[idx], title: e.target.value };
                                                setHowToData({...howToData, guides: newGuides});
                                            }} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-[12px] font-bold outline-none" placeholder="ចំណងជើង..."/>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">អត្ថបទខាងក្រោមចំណងជើង</label>
                                            <textarea value={g.text || ''} onChange={e => {
                                                howToDirtyRef.current = true;
                                                const newGuides = [...howToData.guides];
                                                newGuides[idx] = { ...newGuides[idx], text: e.target.value };
                                                setHowToData({...howToData, guides: newGuides});
                                            }} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-[12px] font-medium h-20 outline-none" placeholder="អត្ថបទ..."></textarea>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">រូបភាព (Upload Picture)</label>
                                            <label className="relative flex flex-col items-center justify-center w-full h-24 border border-dashed border-slate-300 bg-slate-50 rounded-lg cursor-pointer overflow-hidden hover:bg-slate-100 transition-colors">
                                                {g.image ? <img src={g.image} alt="preview" className="w-full h-full object-cover" /> : <div className="text-[10px] font-bold text-slate-400 flex flex-col items-center"><ImageSvgIcon className="mb-1 w-5 h-5"/> ជ្រើសរើសរូបភាព</div>}
                                                <input type="file" accept="image/*" className="hidden" onChange={e => {
                                                    const file = e.target.files && e.target.files[0];
                                                    if (!file) return;
                                                    const r = new FileReader();
                                                    r.onload = () => {
                                                        const rawDataUrl = r.result;
                                                        const img = new Image();
                                                        img.onload = () => {
                                                            try {
                                                                const maxSide = 800;
                                                                let w = img.width;
                                                                let h = img.height;
                                                                if (w > maxSide || h > maxSide) {
                                                                    if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
                                                                    else { w = Math.round((w * maxSide) / h); h = maxSide; }
                                                                }
                                                                const canvas = document.createElement('canvas');
                                                                canvas.width = w;
                                                                canvas.height = h;
                                                                const ctx = canvas.getContext('2d');
                                                                ctx.drawImage(img, 0, 0, w, h);
                                                                const compressed = canvas.toDataURL('image/jpeg', 0.78);
                                                                howToDirtyRef.current = true;
                                                                setHowToData(prev => {
                                                                    const next = [...(prev.guides || [])];
                                                                    if (next[idx]) next[idx] = { ...next[idx], image: compressed };
                                                                    return { ...prev, guides: next };
                                                                });
                                                            } catch (cErr) {
                                                                howToDirtyRef.current = true;
                                                                setHowToData(prev => {
                                                                    const next = [...(prev.guides || [])];
                                                                    if (next[idx]) next[idx] = { ...next[idx], image: rawDataUrl };
                                                                    return { ...prev, guides: next };
                                                                });
                                                            }
                                                        };
                                                        img.onerror = () => {
                                                            howToDirtyRef.current = true;
                                                            setHowToData(prev => {
                                                                const next = [...(prev.guides || [])];
                                                                if (next[idx]) next[idx] = { ...next[idx], image: rawDataUrl };
                                                                return { ...prev, guides: next };
                                                            });
                                                        };
                                                        img.src = rawDataUrl;
                                                    };
                                                    r.readAsDataURL(file);
                                                }} />
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            <button onClick={() => {
                                howToDirtyRef.current = true;
                                setHowToData({...howToData, guides: [...(howToData.guides || []), {title: '', text: '', image: ''}]});
                            }} className="w-full py-2 border-2 border-dashed border-[#38BDF8] text-[#38BDF8] bg-sky-50 hover:bg-sky-100 rounded-lg font-black text-[11px] transition-colors">+ បន្ថែមចំណងជើង និងអត្ថបទថ្មី</button>
                        </div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <h4 className="font-bold text-[12px] text-slate-800 mb-2">ផ្នែកទី២: Video ការណែនាំ</h4>
                        <div>
                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">YouTube ឬ Facebook Video URL</label>
                            <input type="text" value={howToData.videoUrl || ''} onChange={e => { howToDirtyRef.current = true; setHowToData({...howToData, videoUrl: e.target.value}); }} className="w-full bg-white border border-slate-200 rounded-lg px-2 py-2 text-[12px] font-bold outline-none" placeholder="ឧ. https://www.youtube.com/watch?v=... ឬ លីងវីដេអូ Facebook"/>
                        </div>
                    </div>
                </div>
                )}
             </div>
          )}

          {activeTab === 'security' && (() => {
             const breachLogs = (cyberLogs || []).filter(l => l && l.entryKind !== 'device_admin');
             const deviceAdminLogs = (cyberLogs || []).filter(l => l && l.entryKind === 'device_admin');
             let myDeviceId = '';
             try { myDeviceId = localStorage.getItem('tp_cambodia_device_id') || ''; } catch {}
             return (
             <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4 animate-in fade-in">
                 <div className="flex justify-between items-center border-b border-slate-100 pb-2 gap-2">
                     <h3 className="font-black text-[13px] text-[#0F2B5C] flex items-center gap-1.5">
                       {securitySubTab === 'device_admin' ? <Smartphone className="w-4.5 h-4.5 text-[#0F2B5C]"/> : <Shield className="w-4.5 h-4.5 text-rose-500"/>}
                       {securitySubTab === 'device_admin' ? 'DEVICE ADMIN' : 'SECURITY CYBER LOGS'}
                     </h3>
                     <button onClick={() => clearLog(null, securitySubTab)} className="text-[10px] bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 px-2.5 py-1.5 rounded-lg font-black flex items-center gap-1 shrink-0">
                        <Trash2 className="w-3.5 h-3.5"/> សម្អាត Logs ទាំងអស់
                     </button>
                 </div>

                 <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                    <button
                      type="button"
                      onClick={() => setSecuritySubTab('breach')}
                      className={`flex-1 py-2 px-2 rounded-lg text-[11px] font-black transition-all flex items-center justify-center gap-1.5 ${securitySubTab === 'breach' ? 'bg-[#0F2B5C] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200'}`}
                    >
                      <Shield className="w-3.5 h-3.5" /> Security Logs ({breachLogs.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSecuritySubTab('device_admin')}
                      className={`flex-1 py-2 px-2 rounded-lg text-[11px] font-black transition-all flex items-center justify-center gap-1.5 ${securitySubTab === 'device_admin' ? 'bg-[#0F2B5C] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200'}`}
                    >
                      <Smartphone className="w-3.5 h-3.5" /> Device Admin ({deviceAdminLogs.length})
                    </button>
                 </div>

                 {securitySubTab === 'breach' ? (
                 <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1 hide-scrollbar">
                     {breachLogs.length === 0 ? (
                         <p className="text-center py-8 text-[11px] font-bold text-slate-400">គ្មានសកម្មភាពគួរឱ្យសង្ស័យឡើយ ✅</p>
                     ) : (
                         breachLogs.map(log => log && (
                             <div key={log.id} className="p-3 bg-rose-50/50 rounded-xl border border-rose-100 flex justify-between items-start gap-2 text-left">
                                 <div>
                                     <p className="text-[12px] font-black text-rose-600 flex items-center gap-1">⚠️ {safeStr(log.type)}</p>
                                     <p className="text-[10px] text-slate-500 mt-0.5">ឈ្មោះ: <span className="font-bold text-slate-700">{safeStr(log.username)}</span> | IP: <span className="font-bold text-slate-700">{safeStr(log.ip)}</span></p>
                                     <p className="text-[9.5px] text-slate-400 font-bold mt-1 tracking-wider leading-relaxed">Device: {safeStr(log.device)}</p>
                                      {log.coords && log.coords.lat && log.coords.lng && (
                                         <a 
                                            href={`https://www.google.com/maps?q=${log.coords.lat},${log.coords.lng}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 mt-2 px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10.5px] font-black shadow-sm active:scale-95 transition-all"
                                         >
                                            <MapPin className="w-3.5 h-3.5" /> ទីតាំង
                                         </a>
                                      )}
                                  </div>
                                 <div className="text-right shrink-0">
                                     <span className="text-[8.5px] text-slate-400 font-bold block">{new Date(log.timestamp).toLocaleTimeString()}</span>
                                     <button onClick={() => clearLog(log.id)} className="p-1 text-rose-500 hover:text-rose-700 mt-1 block ml-auto"><Trash2 className="w-3.5 h-3.5"/></button>
                                 </div>
                             </div>
                         ))
                     )}
                 </div>
                 ) : (
                 <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1 hide-scrollbar">
                     <p className="text-[10.5px] text-slate-500 font-bold bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                       កត់ត្រាឧបករណ៍ទាំងអស់ដែលបានចូលគណនី Admin ដោយជោគជ័យ (រួមទាំងការវាយលេខសម្ងាត់ត្រូវតែ ១ ដង)។
                     </p>
                     {deviceAdminLogs.length === 0 ? (
                         <p className="text-center py-8 text-[11px] font-bold text-slate-400">មិនទាន់មានកំណត់ត្រាឧបករណ៍ចូល Admin នៅឡើយទេ</p>
                     ) : (
                         deviceAdminLogs.map(log => {
                           const isThisDevice = Boolean(myDeviceId && log.deviceId && log.deviceId === myDeviceId);
                           const attemptsUsed = Number(log.attemptsUsed || 1);
                           const hasCoords = log.coords && Number.isFinite(Number(log.coords.lat)) && Number.isFinite(Number(log.coords.lng));
                           return (
                             <div key={log.id} className={`p-3 rounded-xl border flex justify-between items-start gap-2.5 text-left ${isThisDevice ? 'bg-emerald-50/40 border-emerald-200' : 'bg-amber-50/50 border-amber-200'}`}>
                                 <div className="min-w-0 flex-1 space-y-1">
                                     <div className="flex items-start gap-1.5 flex-wrap">
                                         <p className="text-[12px] font-black text-[#0F2B5C] flex items-center gap-1.5">
                                           <Smartphone className={`w-3.5 h-3.5 shrink-0 ${isThisDevice ? 'text-emerald-600' : 'text-amber-600'}`} />
                                           <span>{safeStr(log.deviceName || log.device)}</span>
                                         </p>
                                     </div>
                                     <div className="flex flex-wrap gap-1 pt-0.5">
                                         <span className="px-2 py-0.5 rounded-md text-[9.5px] font-black bg-sky-50 text-sky-700 border border-sky-200">
                                           {attemptsUsed === 1 ? 'វាយត្រូវតែ ១ ដង' : `លើកទី ${attemptsUsed}`}
                                         </span>
                                         <span className={`px-2 py-0.5 rounded-md text-[9.5px] font-black border ${isThisDevice ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-rose-100 text-rose-700 border-rose-200'}`}>
                                           {isThisDevice ? 'ឧបករណ៍នេះ' : 'ឧបករណ៍ផ្សេង!'}
                                         </span>
                                         {log.isPWA && (
                                           <span className="px-2 py-0.5 rounded-md text-[9.5px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">PWA</span>
                                         )}
                                     </div>
                                     <p className="text-[10.5px] text-slate-600 pt-0.5">
                                       គណនីឧបករណ៍: <span className="font-bold text-slate-800">{safeStr(log.username || 'ភ្ញៀវ')}</span> | IP: <span className="font-bold text-slate-800">{safeStr(log.ip || '-')}</span>
                                     </p>
                                     <p className="text-[9.5px] text-slate-500 font-bold break-all">
                                       ID ឧបករណ៍: <span className="font-mono text-slate-700">{safeStr(log.deviceId || log.userId || '-')}</span>
                                     </p>
                                     <p className="text-[9.5px] text-slate-500 font-medium">
                                       OS: <span className="font-bold text-slate-700">{safeStr(log.os || '-')}</span> | Browser: <span className="font-bold text-slate-700">{safeStr(log.browser || '-')}</span>
                                       {log.screen ? <> | អេក្រង់: <span className="font-bold text-slate-700">{safeStr(log.screen)}</span></> : null}
                                       {log.timezone ? <> | ម៉ោងតំបន់: <span className="font-bold text-slate-700">{safeStr(log.timezone)}</span></> : null}
                                     </p>
                                     {hasCoords && (
                                       <a
                                         href={`https://www.google.com/maps?q=${encodeURIComponent(`${log.coords.lat},${log.coords.lng}`)}`}
                                         target="_blank"
                                         rel="noreferrer"
                                         className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-1 bg-[#0F2B5C] hover:bg-slate-800 text-white rounded-lg text-[10px] font-black shadow-sm active:scale-95 transition-all"
                                       >
                                         <MapPin className="w-3 h-3" /> ទីតាំង
                                       </a>
                                     )}
                                 </div>
                                 <div className="text-right shrink-0">
                                     <span className="text-[8.5px] text-slate-500 font-bold block">{log.timestamp ? new Date(log.timestamp).toLocaleDateString() : ''}</span>
                                     <span className="text-[8.5px] text-slate-400 font-bold block">{log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : ''}</span>
                                     <button onClick={() => clearLog(log.id)} className="p-1 text-rose-500 hover:text-rose-700 mt-1.5 block ml-auto"><Trash2 className="w-3.5 h-3.5"/></button>
                                 </div>
                             </div>
                           );
                         })
                     )}
                 </div>
                 )}
             </div>
             );
          })()}

          {activeTab === 'settings' && (
             <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4 animate-in fade-in">
                 <h3 className="font-black text-[12.5px] border-l-4 border-[#38BDF8] pl-2 text-[#0F2B5C]">ការកំណត់ចលនាទំព័រដើម & UI</h3>
                 
                 <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                     <div>
                        <h4 className="font-bold text-[12.5px] text-slate-800">ចលនាគ្រាប់ផ្កាយ Cosmic Theme</h4>
                        <p className="text-[10px] text-slate-500 mt-1">នៅពេលបើក វានឹងបង្ហាញផ្កាយ និងកាឡាក់ស៊ីមានចលនា Background ខ្មៅនៅលើទំព័រ Gateway</p>
                     </div>
                     <label className="relative flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only toggle-checkbox" checked={cosmicTheme} onChange={toggleCosmicTheme} />
                        <div className={`w-10 h-6 rounded-full transition-colors duration-300 toggle-label ${cosmicTheme ? 'bg-[#10b981]' : 'bg-slate-300'}`}></div>
                        <div className={`dot absolute left-0.5 top-0.5 bg-white w-5 h-5 rounded-full transition-transform duration-300 ${cosmicTheme ? 'translate-x-4' : 'translate-x-0'}`}></div>
                     </label>
                 </div>

                 <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                     <div>
                        <h4 className="font-bold text-[12.5px] text-slate-800">មុខងារឆាត និងផ្ញើសារ</h4>
                        <p className="text-[10px] text-slate-500 mt-1">បិទបើកការអនុញ្ញាតអោយអ្នកប្រើប្រាស់ទូទៅអាចឆាតគ្នាបាន</p>
                     </div>
                     <label className="relative flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only toggle-checkbox" checked={chatFeatureEnabled} onChange={toggleChatFeature} />
                        <div className={`w-10 h-6 rounded-full transition-colors duration-300 toggle-label ${chatFeatureEnabled ? 'bg-[#10b981]' : 'bg-slate-300'}`}></div>
                        <div className={`dot absolute left-0.5 top-0.5 bg-white w-5 h-5 rounded-full transition-transform duration-300 ${chatFeatureEnabled ? 'translate-x-4' : 'translate-x-0'}`}></div>
                     </label>
                 </div>

                 {!boostFeatureRemoved && (
                     <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-3">
                         <div className="flex justify-between items-start">
                             <div>
                                <h4 className="font-bold text-[12.5px] text-slate-800">ប្រព័ន្ធបង្កើនចំនួនអ្នកប្រើប្រាស់ (Boost Users)</h4>
                                <p className="text-[10px] text-slate-500 mt-1">បើកមុខងារនេះ រាល់ពេលមានអ្នកចូលមើល App ម្តង ចំនួនអ្នកប្រើប្រាស់ក្នុងរបាយការណ៍នឹងកើនឡើងចន្លោះពី ១០ ទៅ ១៥ នាក់។ (បិទ = កើន ១នាក់ធម្មតា)</p>
                             </div>
                             <label className="relative flex items-center cursor-pointer shrink-0 ml-4">
                                <input type="checkbox" className="sr-only toggle-checkbox" checked={boostModeEnabled} onChange={toggleBoostMode} />
                                <div className={`w-10 h-6 rounded-full transition-colors duration-300 toggle-label ${boostModeEnabled ? 'bg-[#10b981]' : 'bg-slate-300'}`}></div>
                                <div className={`dot absolute left-0.5 top-0.5 bg-white w-5 h-5 rounded-full transition-transform duration-300 ${boostModeEnabled ? 'translate-x-4' : 'translate-x-0'}`}></div>
                             </label>
                         </div>
                         <div className="flex justify-end border-t border-slate-200 pt-3">
                             <button onClick={handleRemoveBoostFeature} className="text-[10px] bg-white hover:bg-rose-50 text-rose-500 border border-slate-200 hover:border-rose-200 px-3 py-1.5 rounded-lg font-bold transition-all shadow-sm flex items-center gap-1">
                                <Trash2 className="w-3.5 h-3.5"/> លុបមុខងារនេះ (Remove)
                             </button>
                         </div>
                     </div>
                 )}

                 <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                     <div>
                        <h4 className="font-bold text-[12.5px] text-slate-800">ប្ដូររូបភាពផ្ទៃក្រោយទំព័រស្វាគមន៍ (Gateway Background)</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5">រូបភាពនេះនឹងបង្ហាញនៅលើផ្ទៃខាងក្រោយផ្នែកខាងឆ្វេង (ផ្នែកសរ) នៃទំព័រស្វាគមន៍ដំបូង។</p>
                     </div>
                     <div className="flex items-center gap-3">
                         <div className="w-14 h-14 rounded-lg border border-slate-300 bg-white flex items-center justify-center overflow-hidden">
                             {gatewayBg ? <img src={gatewayBg} alt="Gateway BG" className="w-full h-full object-cover" /> : <span className="text-[9px] text-slate-400">លំនាំដើម (ស)</span>}
                         </div>
                         <div className="flex gap-2">
                             <label className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-700 rounded-xl cursor-pointer shadow-sm active:scale-95 transition-transform">
                                 Upload រូបភាព
                                 <input type="file" accept="image/*" onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                       const r = new FileReader();
                                       r.onload = async () => {
                                          const b64 = r.result;
                                          setGatewayBg(b64);
                                          if (db) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme'), { gatewayBg: b64 }, { merge: true }).catch(()=>{});
                                          showToast('បានប្តូររូបភាព Background ទំព័រស្វាគមន៍ជោគជ័យ ✅');
                                       };
                                       r.readAsDataURL(e.target.files[0]);
                                    }
                                 }} className="hidden" />
                             </label>
                             {gatewayBg && (
                                 <button onClick={async () => {
                                    setGatewayBg('');
                                    if (db) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme'), { gatewayBg: '' }, { merge: true }).catch(()=>{});
                                    showToast('បានកំណត់ទៅលំនាំដើមវិញ');
                                 }} className="px-3 py-2 bg-rose-50 text-rose-600 border border-rose-200 rounded-xl text-[11px] font-bold shadow-sm active:scale-95">
                                     លុបចេញ
                                 </button>
                             )}
                         </div>
                     </div>
                 </div>

                 <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                     <div>
                        <h4 className="font-bold text-[12.5px] text-slate-800">ប្ដូររូបភាពក្នុងប្រអប់ទិន្នន័យទំព័រដើម (Home Banner Icon)</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5">ប្តូររូបមួកបញ្ចាំងការសិក្សាទៅជារូបភាពផ្សេងដែលអ្នកចង់បាន។</p>
                     </div>
                     <div className="flex items-center gap-3">
                         <div className="w-14 h-14 rounded-full border-2 border-[#38BDF8] bg-white flex items-center justify-center overflow-hidden p-0.5">
                             {homeBannerIcon ? <img src={homeBannerIcon} alt="Banner Icon" className="w-full h-full object-cover rounded-full" /> : <GraduationCap className="w-8 h-8 text-[#0F2B5C]" />}
                         </div>
                         <div className="flex gap-2">
                             <label className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-700 rounded-xl cursor-pointer shadow-sm active:scale-95 transition-transform">
                                 Upload រូបភាព
                                 <input type="file" accept="image/*" onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                       const r = new FileReader();
                                       r.onload = async () => {
                                          const b64 = r.result;
                                          setHomeBannerIcon(b64);
                                          if (db) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme'), { homeBannerIcon: b64 }, { merge: true }).catch(()=>{});
                                          showToast('បានប្តូររូបភាព Banner ទំព័រដើមជោគជ័យ ✅');
                                       };
                                       r.readAsDataURL(e.target.files[0]);
                                    }
                                 }} className="hidden" />
                             </label>
                             {homeBannerIcon && (
                                 <button onClick={async () => {
                                    setHomeBannerIcon('');
                                    if (db) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'theme'), { homeBannerIcon: '' }, { merge: true }).catch(()=>{});
                                    showToast('បានកំណត់ទៅលំនាំដើមវិញ');
                                 }} className="px-3 py-2 bg-rose-50 text-rose-600 border border-rose-200 rounded-xl text-[11px] font-bold shadow-sm active:scale-95">
                                     លុបចេញ
                                 </button>
                             )}
                         </div>
                     </div>
                 </div>

                 <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                     <div>
                        <h4 className="font-bold text-[12.5px] text-slate-800">ប្ដូរពណ៌ផ្ទៃក្រោយទូទៅ (Custom App Background Color)</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5">ជ្រើសរើសពណ៌សម្រាប់ផ្ទៃខាងក្រោយទូទៅរបស់កម្មវិធីនៅលើទូរស័ព្ទដៃ។</p>
                     </div>
                     <div className="flex flex-wrap gap-2">
                         {['#f8fafc', '#f1f5f9', '#e2e8f0', '#fef08a', '#ecfdf5', '#fff1f2'].map(colorHex => (
                             <button 
                                key={colorHex} 
                                onClick={() => handleCustomBgChange(colorHex)}
                                className="w-8 h-8 rounded-full border border-slate-300 shadow-sm transition-transform active:scale-90"
                                style={{ backgroundColor: colorHex }}
                                title={colorHex}
                             />
                         ))}
                     </div>
                 </div>
             </div>
          )}

          {activeTab === 'approvals' && (
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
               <h3 className="font-black text-[12.5px] mb-3 border-l-4 border-amber-500 pl-2 text-[#0F2B5C]">សំណើររង់ចាំ (Pending: {pendingLocations?.length||0})</h3>
               <div className="space-y-3">
                 {pendingLocations?.length === 0 ? <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl bg-slate-50"><p className="text-[11px] text-slate-400 font-bold">គ្មានសំណើរថ្មីទេ</p></div> : 
                   pendingLocations.filter(Boolean).map(loc => {
                     const displayTitle = safeStr(loc.title);
                     return (
                     <div key={loc.id} className="p-3 bg-slate-50 rounded-xl flex flex-col md:flex-row justify-between md:items-center gap-3 border border-slate-200 shadow-sm animate-in slide-in-from-bottom-2">
                        <div className="flex items-start gap-3 w-full md:w-auto">
                          {loc.image ? <img src={loc.image} loading="lazy" decoding="async" className="w-16 aspect-[16/10] object-cover rounded-lg bg-slate-200 shrink-0 shadow-sm border border-slate-200" alt="loc"/> : <div className="w-16 aspect-[16/10] rounded-lg bg-slate-200 shrink-0 border border-slate-200 flex items-center justify-center text-slate-400"><MapPin className="w-4 h-4"/></div>}
                          <div className="flex-1">
                            <p className="font-black text-[13px] text-[#0F2B5C] leading-tight line-clamp-1">{displayTitle}</p>
                            <p className="text-[10px] text-slate-600 font-bold mt-1 bg-white px-1.5 py-0.5 rounded border border-slate-200 w-fit">{safeStr(loc.category)}</p>
                            <p className="text-[9.5px] text-slate-500 mt-1">ស្នើដោយ: {safeStr(loc.author)}</p>
                          </div>
                        </div>
                        <div className="flex gap-2 w-full md:w-auto">
                          <button onClick={()=>handleApprove(loc.id, loc.authorUid || null)} className="flex-1 md:flex-none bg-[#10b981] text-white px-4 py-2 rounded-lg font-bold text-[11px]">ព្រម</button>
                          <button onClick={()=>handleReject(loc.id, loc.authorUid || null)} className="flex-1 md:flex-none bg-rose-50 text-rose-600 border border-rose-200 px-4 py-2 rounded-lg font-bold text-[11px]">មិនព្រម</button>
                        </div>
                     </div>
                   )})
                 }
               </div>
            </div>
          )}

          {activeTab === 'appeals' && (
             <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 animate-in fade-in duration-200">
                <h3 className="font-black text-[12.5px] border-l-4 border-sky-500 pl-2 text-[#0F2B5C] mb-3">សំណើសម្រុះសម្រួលទណ្ឌកម្ម (Appeals List)</h3>
                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1 hide-scrollbar">
                   {appeals.length === 0 ? (
                      <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl bg-slate-50"><p className="text-[11px] text-slate-400 font-bold">គ្មានសំណើរសុំសម្រុះសម្រួលថ្មីទេ</p></div>
                   ) : (
                      appeals.map(item => item && (
                         <div key={item.userId} className="p-3 bg-slate-50 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-2.5">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                               <div className="flex items-center gap-2.5">
                                  <img src={item.photo} className="w-12 aspect-[16/10] object-cover rounded-lg border border-slate-200 bg-white" alt="Facial Verification" />
                                  <div>
                                     <h4 className="font-black text-[12px] text-[#0F2B5C]">{safeStr(item.username)}</h4>
                                     <span className="text-[9px] text-slate-400 font-bold block mt-0.5">{new Date(item.timestamp).toLocaleString()}</span>
                                  </div>
                               </div>
                               <div className="flex gap-1.5 w-full sm:w-auto">
                                  <button onClick={() => handleApproveAppeal(item)} className="flex-1 sm:flex-none bg-[#10b981] text-white px-3 py-1.5 rounded-lg font-black text-[10px]">យល់ព្រម</button>
                                  <button onClick={() => handleRejectAppeal(item)} className="flex-1 sm:flex-none bg-rose-50 text-rose-500 border border-rose-100 px-3 py-1.5 rounded-lg font-black text-[10px]">បដិសេធ</button>
                               </div>
                            </div>
                            <div className="bg-white p-2.5 rounded-lg border border-slate-100 text-[11px] text-slate-600 font-medium italic">
                               "{safeStr(item.text)}"
                            </div>
                         </div>
                      ))
                   )}
                </div>
             </div>
          )}

          {activeTab === 'data' && (
             <div className="space-y-3 animate-in fade-in duration-200">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                   <h3 className="font-black text-[12.5px] mb-3 border-l-4 border-[#38BDF8] pl-2 text-[#0F2B5C]">រចនាសម្ព័ន្ធទីតាំង (រតនមណ្ឌល)</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                       <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                           <label className="text-[10px] font-bold text-slate-600 mb-1 block">បន្ថែមឃុំថ្មី</label>
                           <form onSubmit={handleAddCommune} className="flex gap-1">
                               <input type="text" value={newCommune} onChange={e=>setNewCommune(e.target.value)} placeholder="ឈ្មោះឃុំ..." className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[12px] outline-none text-slate-800 m-0"/>
                               <button type="submit" disabled={isSavingRegion} className="btn-gradient px-3 rounded-lg text-[10px] font-black disabled:opacity-60">{isSavingRegion ? '...' : 'បន្ថែម'}</button>
                           </form>
                       </div>
                       <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                           <label className="text-[10px] font-bold text-slate-600 mb-1 block">បន្ថែមភូមិថ្មី</label>
                           <form onSubmit={handleAddVillage} className="space-y-1.5">
                               <select value={selectedCommune} onChange={e=>setSelectedCommune(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-[12px] outline-none text-slate-800 m-0 cursor-pointer">
                                   <option value="">ជ្រើសរើសឃុំ...</option>
                                   {dbRegions && dbRegions["រតនមណ្ឌល"] && Object.keys(dbRegions["រតនមណ្ឌល"]).map(c=><option key={c} value={c}>{c}</option>)}
                               </select>
                               <div className="flex gap-1">
                                   <input type="text" value={newVillage} onChange={e=>setNewVillage(e.target.value)} placeholder="ឈ្មោះភូមិ..." className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[12px] outline-none text-slate-800 m-0"/>
                                   <button type="submit" disabled={isSavingRegion} className="btn-gradient px-3 rounded-lg text-[10px] font-black disabled:opacity-60">{isSavingRegion ? '...' : 'បន្ថែម'}</button>
                               </div>
                           </form>
                       </div>
                   </div>
                   
                   <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1 hide-scrollbar">
                       {dbRegions && dbRegions["រតនមណ្ឌល"] && Object.entries(dbRegions["រតនមណ្ឌល"]).map(([cName, villages]) => {
                           const vList = Array.isArray(villages) ? villages : [];
                           return (
                           <div key={cName} className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
                               <div className="bg-slate-100 p-2 flex justify-between items-center border-b border-slate-200">
                                   <span className="font-black text-[11.5px] text-[#0F2B5C]">ឃុំ: {cName}</span>
                                   <button onClick={()=>handleDeleteCommune(cName)} className="text-rose-500 p-1 bg-white rounded-md border border-rose-100"><Trash2 className="w-3.5 h-3.5"/></button>
                               </div>
                               <div className="p-2 flex flex-wrap gap-1">
                                   {vList.length === 0 ? <span className="text-[9px] text-slate-400">គ្មានភូមិ</span> : 
                                     vList.map(vName => (
                                         <div key={vName} className="bg-white border border-slate-200 px-2 py-0.5 rounded-lg text-[9px] font-bold text-slate-600 flex items-center gap-1">
                                             {vName} <button onClick={()=>handleDeleteVillage(cName, vName)} className="text-slate-400 hover:text-rose-500"><XCircle className="w-3 h-3"/></button>
                                         </div>
                                     ))
                                   }
                               </div>
                           </div>
                           );
                       })}
                   </div>
                </div>

                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-black text-[12.5px] mb-3 border-l-4 border-[#0F2B5C] pl-2 text-[#0F2B5C]">ទិន្នន័យដែលបានអនុម័តសរុប ({locations.filter(l=>l && l.status==='approved').length})</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                            <h4 className="font-black text-[10.5px] mb-2 text-[#0F2B5C] bg-white p-1.5 rounded-lg border border-slate-100">១. ស្រុករតនមណ្ឌល</h4>
                            <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1 hide-scrollbar">
                               {locations.filter(l=>l && l.status==='approved' && l.district === 'រតនមណ្ឌល').length === 0 ? <p className="text-center py-4 text-[10px] text-slate-400 font-bold border border-dashed border-slate-200 rounded-lg">គ្មានទិន្នន័យ</p> :
                                 locations.filter(l=>l && l.status==='approved' && l.district === 'រតនមណ្ឌល').map(loc => {
                                   if (!loc) return null;
                                   const displayTitle = safeStr(loc.title);
                                   const normalizedContacts = parseContactsList(loc).map(c => ({ name: c.name, phones: c.phones }));
                                   const openEdit = () => {
                                     setShowJsonContacts(false);
                                     setEditingLoc({
                                       ...loc,
                                       originalImage: loc.originalImage || loc.image || '',
                                       contacts: normalizedContacts.length > 0 ? normalizedContacts : [{ name: '', phones: [''] }],
                                       _rawContacts: JSON.stringify(normalizedContacts, null, 2),
                                       _jsonError: ''
                                     });
                                   };
                                   const toggleHideLoc = async () => {
                                     const nextHidden = !loc.isHidden;
                                     if (db) await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_admin_data', loc.id), { isHidden: nextHidden }).catch(()=>{});
                                     if (typeof setLocations === 'function') {
                                       setLocations(prev => (prev || []).map(x => x && x.id === loc.id ? { ...x, isHidden: nextHidden } : x));
                                     }
                                     showToast(nextHidden ? 'បានបិទទិន្នន័យមិនឲ្យបង្ហាញក្នុង App ✅' : 'បានបើកទិន្នន័យឲ្យបង្ហាញក្នុង App វិញ ✅');
                                   };
                                   return (
                                   <div key={loc.id} className={`flex justify-between items-center p-2 rounded-lg border shadow-sm ${loc.isHidden ? 'bg-slate-100 border-slate-300 opacity-75' : 'bg-white border-slate-200'}`}>
                                      <div className="flex items-center gap-2 min-w-0">
                                         {loc.image ? <img src={loc.image} loading="lazy" decoding="async" className="w-10 aspect-[16/10] object-cover rounded-md border border-slate-200 shrink-0" alt="loc"/> : <div className="w-10 aspect-[16/10] rounded-md border border-slate-200 bg-slate-100 shrink-0 flex items-center justify-center text-slate-300"><MapPin className="w-3 h-3"/></div>}
                                         <div className="min-w-0">
                                            <p className="text-[11.5px] font-black text-[#0F2B5C] line-clamp-1">
                                              {displayTitle}
                                              {loc.isHidden && <span className="ml-1 text-[9px] text-rose-500 font-bold">(បានបិទ)</span>}
                                            </p>
                                            <p className="text-[9px] text-slate-500 font-bold mt-0.5">{safeStr(loc.commune)} • {safeStr(loc.village)}</p>
                                         </div>
                                      </div>
                                      <div className="flex gap-1 shrink-0">
                                         <button onClick={toggleHideLoc} title={loc.isHidden ? 'បើកបង្ហាញវិញ' : 'បិទការបង្ហាញ'} className={`p-1 rounded-md border ${loc.isHidden ? 'bg-slate-200 text-slate-600 border-slate-300' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}`}>
                                            {loc.isHidden ? <EyeOff className="w-3 h-3"/> : <Eye className="w-3 h-3"/>}
                                         </button>
                                         <button onClick={openEdit} className="p-1 bg-amber-50 text-amber-600 rounded-md border border-amber-100"><Edit3 className="w-3 h-3"/></button>
                                         <button onClick={()=>confirmDeleteLocation(loc.id)} className="p-1 bg-rose-50 text-rose-600 rounded-md border border-rose-100"><Trash2 className="w-3 h-3"/></button>
                                      </div>
                                   </div>
                               )})}
                            </div>
                        </div>

                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                            <h4 className="font-black text-[10.5px] mb-2 text-[#38BDF8] bg-white p-1.5 rounded-lg border border-slate-100">២. ស្រុកផ្សេងៗ</h4>
                            <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1 hide-scrollbar">
                               {locations.filter(l=>l && l.status==='approved' && l.district !== 'រតនមណ្ឌល').length === 0 ? <p className="text-center py-4 text-[10px] text-slate-400 font-bold border border-dashed border-slate-200 rounded-lg">គ្មានទិន្នន័យ</p> :
                                 locations.filter(l=>l && l.status==='approved' && l.district !== 'រតនមណ្ឌល').map(loc => {
                                   if (!loc) return null;
                                   const displayTitle = safeStr(loc.title);
                                   const normalizedContacts = parseContactsList(loc).map(c => ({ name: c.name, phones: c.phones }));
                                   const openEdit = () => {
                                     setShowJsonContacts(false);
                                     setEditingLoc({
                                       ...loc,
                                       originalImage: loc.originalImage || loc.image || '',
                                       contacts: normalizedContacts.length > 0 ? normalizedContacts : [{ name: '', phones: [''] }],
                                       _rawContacts: JSON.stringify(normalizedContacts, null, 2),
                                       _jsonError: ''
                                     });
                                   };
                                   const toggleHideLoc = async () => {
                                     const nextHidden = !loc.isHidden;
                                     if (db) await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'user_admin_data', loc.id), { isHidden: nextHidden }).catch(()=>{});
                                     if (typeof setLocations === 'function') {
                                       setLocations(prev => (prev || []).map(x => x && x.id === loc.id ? { ...x, isHidden: nextHidden } : x));
                                     }
                                     showToast(nextHidden ? 'បានបិទទិន្នន័យមិនឲ្យបង្ហាញក្នុង App ✅' : 'បានបើកទិន្នន័យឲ្យបង្ហាញក្នុង App វិញ ✅');
                                   };
                                   return (
                                   <div key={loc.id} className={`flex justify-between items-center p-2 rounded-lg border shadow-sm ${loc.isHidden ? 'bg-slate-100 border-slate-300 opacity-75' : 'bg-white border-slate-200'}`}>
                                      <div className="flex items-center gap-2 min-w-0">
                                         {loc.image ? <img src={loc.image} loading="lazy" decoding="async" className="w-10 aspect-[16/10] object-cover rounded-md border border-slate-200 shrink-0" alt="loc"/> : <div className="w-10 aspect-[16/10] rounded-md border border-slate-200 bg-slate-100 shrink-0 flex items-center justify-center text-slate-300"><MapPin className="w-3 h-3"/></div>}
                                         <div className="min-w-0">
                                            <p className="text-[11.5px] font-black text-[#0F2B5C] line-clamp-1">
                                              {displayTitle}
                                              {loc.isHidden && <span className="ml-1 text-[9px] text-rose-500 font-bold">(បានបិទ)</span>}
                                            </p>
                                            <p className="text-[9px] text-slate-500 font-bold mt-0.5">{safeStr(loc.district)}</p>
                                         </div>
                                      </div>
                                      <div className="flex gap-1 shrink-0">
                                         <button onClick={toggleHideLoc} title={loc.isHidden ? 'បើកបង្ហាញវិញ' : 'បិទការបង្ហាញ'} className={`p-1 rounded-md border ${loc.isHidden ? 'bg-slate-200 text-slate-600 border-slate-300' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}`}>
                                            {loc.isHidden ? <EyeOff className="w-3 h-3"/> : <Eye className="w-3 h-3"/>}
                                         </button>
                                         <button onClick={openEdit} className="p-1 bg-amber-50 text-amber-600 rounded-md border border-amber-100"><Edit3 className="w-3 h-3"/></button>
                                         <button onClick={()=>confirmDeleteLocation(loc.id)} className="p-1 bg-rose-50 text-rose-600 rounded-md border border-rose-100"><Trash2 className="w-3 h-3"/></button>
                                      </div>
                                   </div>
                               )})}
                            </div>
                        </div>
                    </div>
                </div>
             </div>
          )}
      </div>
    </div>
  );
};

const LocationCard = ({ location, isFavorite, onToggleFavorite, onClick }) => {
  const displayTitle = safeStr(location.title);
  const contactLines = parseContactsList(location);
  const theme = getCategoryTheme(location.category);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between group relative transition-all hover:shadow-md">
      <div className="absolute top-2 right-2 z-10">
         <button onClick={(e)=>{ e.stopPropagation(); onToggleFavorite(); }} className={`p-1.5 rounded-full backdrop-blur-md shadow-sm transition active:scale-95 ${isFavorite ? 'bg-emerald-50 border border-emerald-200 text-emerald-500' : 'bg-white/90 border border-slate-200 text-slate-400 hover:text-slate-600'}`}>
            <Pin className={`w-3.5 h-3.5 ${isFavorite ? 'fill-emerald-500 text-emerald-500' : ''}`} />
         </button>
      </div>
      
      <div className="cursor-pointer flex flex-col h-full" onClick={onClick}>
         <div className="w-full aspect-[16/10] bg-slate-100 overflow-hidden relative shrink-0 border-b border-slate-100">
            {location.image ? (
               <img src={location.image} loading="lazy" decoding="async" className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-500" alt="img" />
            ) : (
               <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-300"><MapPin className="w-8 h-8"/></div>
            )}
         </div>
         <div className="p-3 flex flex-col justify-between flex-1 bg-white">
            <div>
               <div className="flex items-center gap-1.5 mb-2">
                   <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border flex items-center gap-1 w-fit ${theme.badge}`}>
                       {theme.emoji} {safeStr(location.category)}
                   </span>
                   <span className="text-[10px] text-slate-300">|</span>
                   <span className="text-[10px] font-bold text-slate-500 flex items-center gap-0.5"><MapPin className={`w-3 h-3 ${theme.icon}`}/> {safeStr(location.commune) || 'រតនមណ្ឌល'}</span>
               </div>
               
               <h3 className="font-bold text-[14px] leading-tight line-clamp-1 mb-2 text-slate-900">{displayTitle}</h3>
               
               <div className="mb-2 space-y-1">
                 {contactLines.slice(0, 1).map((c, i) => (
                    <div key={i} className="text-[11.5px] font-medium truncate text-slate-800">
                       👤 {safeStr(c.name)}: <span className="font-bold ml-1 text-sky-600">{(c.phones && c.phones.length > 0 ? c.phones : [c.phone]).filter(Boolean).join(' / ')}</span>
                    </div>
                 ))}
               </div>

               <p className="text-[11.5px] text-slate-700 leading-relaxed line-clamp-2 mb-2 font-medium">{safeStr(location.desc)}</p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 mt-auto">
               <span className="text-[10px] font-bold flex items-center gap-1 px-2 py-0.5 rounded-md border text-slate-500 bg-slate-50 border-slate-200"><Eye className="w-3.5 h-3.5 text-slate-400"/> {location.views || 0} ដង</span>
               <span className="text-[10px] font-bold text-[#38BDF8] flex items-center gap-0.5">លម្អិត <ArrowRight className="w-3 h-3"/></span>
            </div>
         </div>
      </div>
    </div>
  );
};

const LocationDetailModal = ({ location, onClose, favorites = {}, toggleFavorite, gpsCoords, onCallTrigger, onChatTrigger, onSendLocationTrigger, chatFeatureEnabled, isAdmin, onLogAction }) => {
  const [personCallPicker, setPersonCallPicker] = useState(null);
  const isFav = favorites && location && favorites[location.id];
  const displayTitle = safeStr(location.title);
  const calculatedDistanceVal = gpsCoords && location.coords ? calculateDistance(gpsCoords.lat, gpsCoords.lng, location.coords.lat, location.coords.lng) : 0;
  const contactLines = parseContactsList(location);
  const theme = getCategoryTheme(location.category);

  return (
    <div className="fixed inset-0 z-[1500] bg-slate-900/60 flex items-center justify-center px-3.5 pt-[calc(env(safe-area-inset-top,0px)+14px)] pb-[calc(env(safe-area-inset-bottom,0px)+14px)] pointer-events-auto font-khmer">
       <div className="bg-white w-full max-w-lg rounded-[20px] overflow-hidden shadow-2xl flex flex-col max-h-[82dvh] border border-slate-200 animate-in zoom-in-95 duration-300">
          <div className="relative w-full aspect-[16/10] bg-slate-100 shrink-0">
             <img src={location.image} className="w-full h-full object-cover object-center" alt="loc"/>
             <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3.5 flex items-end justify-between">
                <div>
                   <h2 className="text-white font-black text-[15px] mt-1.5 leading-tight drop-shadow-lg">{displayTitle}</h2>
                </div>
                <button onClick={() => toggleFavorite(location.id)} className={`p-2.5 rounded-full backdrop-blur-md active:scale-95 transition ${isFav ? 'bg-emerald-500 text-white shadow-lg border border-emerald-400' : 'bg-white/90 text-slate-500 border border-slate-200/50'}`}>
                   <Pin className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`}/>
                </button>
             </div>
             <button onClick={onClose} className="absolute top-2.5 right-2.5 p-1.5 bg-white/80 rounded-full text-slate-700 shadow-sm backdrop-blur-sm hover:bg-white"><X className="w-4 h-4"/></button>
          </div>
          <div className="p-3.5 overflow-y-auto flex-1 space-y-3.5 hide-scrollbar">
             
             <div className="flex items-center gap-2 mb-1">
                 <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1.5 w-fit ${theme.badge}`}>
                    {theme.emoji} {safeStr(location.category)}
                 </span>
                 <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200">
                    <MapPin className={`w-3.5 h-3.5 ${theme.icon}`}/> {safeStr(location.district)}
                 </span>
             </div>
             
             <div className="p-3 rounded-xl border space-y-2.5 shadow-sm bg-slate-50 border-slate-200">
                <span className={`text-[10px] font-black uppercase tracking-widest block ${theme.icon}`}>បញ្ជីខ្សែទូរស័ព្ទទាក់ទង ({contactLines.reduce((sum, c) => sum + ((c.phones && c.phones.length > 0) ? c.phones.length : (c.phone ? 1 : 0)), 0)})</span>
                <div className="space-y-2">
                   {contactLines.map((c, i) => {
                      const phonesList = (Array.isArray(c.phones) && c.phones.length > 0)
                        ? c.phones.filter(Boolean)
                        : (c.phone ? [c.phone] : []);
                      return (
                      <div key={i} className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-[0_2px_4px_rgba(0,0,0,0.02)] space-y-1.5">
                         <span className="text-[13.5px] font-black block leading-tight text-slate-800">{safeStr(c.name)}</span>
                         <div className="space-y-1.5">
                            {phonesList.map((ph, phIdx) => (
                               <div key={phIdx} className="flex justify-between items-center bg-slate-50/70 px-2.5 py-1.5 rounded-lg border border-slate-100">
                                  <span className="text-[12px] font-bold tracking-wider text-sky-600">{safeStr(ph)}</span>
                                  <a 
                                    href={`tel:${ph}`}
                                    onClick={() => onLogAction && onLogAction('action_call', 'Call ទូរស័ព្ទ', `${displayTitle} - ${safeStr(c.name)}`, ph)}
                                    className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm border active:scale-90 transition-transform ${theme.solid}`}
                                  >
                                     <Phone className="w-3.5 h-3.5"/>
                                  </a>
                               </div>
                            ))}
                         </div>
                      </div>
                      );
                   })}
                </div>
             </div>

             <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5">
                <span className={`text-[10px] font-bold uppercase block ${theme.icon}`}>អាសយដ្ឋាន</span>
                <p className="font-bold text-[13px] flex items-center gap-1.5 text-slate-800"><MapPin className={`w-4 h-4 ${theme.icon}`}/> {safeStr(location.district)} • {safeStr(location.commune)} • {safeStr(location.village)}</p>
                {calculatedDistanceVal > 0 && (
                   <span className="inline-block bg-emerald-50 text-emerald-700 text-[10.5px] font-bold border border-emerald-200 px-2.5 py-1 rounded-lg mt-1 shadow-sm">
                      📍 ចម្ងាយពីអ្នក: {calculatedDistanceVal < 1 ? `${Math.round(calculatedDistanceVal * 1000)} ម៉ែត្រ (m)` : `${calculatedDistanceVal} គីឡូម៉ែត្រ (KM)`}
                   </span>
                )}
             </div>

             <div className="space-y-1.5">
                <span className={`text-[10px] font-bold uppercase block ${theme.icon}`}>ព័ត៌មានលម្អិត</span>
                <p className="text-[13.5px] text-slate-700 leading-relaxed font-medium bg-slate-50 p-3.5 rounded-xl border border-slate-200">{safeStr(location.desc || 'គ្មានការពណ៌នាព័ត៌មានបន្ថែមទេ។')}</p>
             </div>
          </div>
          
          <div className="p-2.5 bg-slate-50 border-t border-slate-100 shrink-0 flex gap-2">
             <button 
                type="button"
                onClick={() => onCallTrigger(location)} 
                className="flex-1 py-2.5 rounded-xl font-black text-[11.5px] flex flex-col items-center justify-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-600 shadow-sm active:scale-95 transition-all"
             >
                <Phone className="w-4.5 h-4.5" />
                <span>ទូរស័ព្ទ</span>
             </button>

             <a 
                href={location.coords ? `https://www.google.com/maps/dir/?api=1&destination=${location.coords.lat},${location.coords.lng}&travelmode=driving&dir_action=navigate` : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(displayTitle + ' ' + (location.commune||''))}&travelmode=driving&dir_action=navigate`} 
                target="_blank" 
                rel="noreferrer"
                onClick={() => onLogAction && onLogAction('action_map', 'ចុចមើលផែនទី', displayTitle)}
                className="flex-1 py-2.5 bg-[#0F2B5C] text-white border border-[#0F2B5C] rounded-xl font-black text-[11.5px] flex flex-col items-center justify-center gap-1 shadow-sm active:scale-95 transition-all"
              >
                <MapSvgIcon className="text-[#38BDF8] w-4.5 h-4.5"/>
                <span>ផែនទី</span>
             </a>
          </div>
       </div>
    </div>
  );
};