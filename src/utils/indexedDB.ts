import { openDB, IDBPDatabase } from 'idb';
import { Template, Project, ColorTheme } from '../types';

const DB_NAME = 'PawPosterDB';
const DB_VERSION = 1;

const STORES = {
  TEMPLATES: 'templates',
  PROJECTS: 'projects',
  COLOR_THEMES: 'colorThemes',
  IMAGES: 'images',
};

interface PawPosterDB {
  templates: Template;
  projects: Project;
  colorThemes: ColorTheme;
  images: { id: string; data: string; createdAt: number };
}

let dbInstance: IDBPDatabase<PawPosterDB> | null = null;

export const initDB = async (): Promise<IDBPDatabase<PawPosterDB>> => {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<PawPosterDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORES.TEMPLATES)) {
        const templateStore = db.createObjectStore(STORES.TEMPLATES, {
          keyPath: 'id',
        });
        templateStore.createIndex('isEmergency', 'isEmergency');
        templateStore.createIndex('createdAt', 'createdAt');
      }

      if (!db.objectStoreNames.contains(STORES.PROJECTS)) {
        const projectStore = db.createObjectStore(STORES.PROJECTS, {
          keyPath: 'id',
        });
        projectStore.createIndex('updatedAt', 'updatedAt');
      }

      if (!db.objectStoreNames.contains(STORES.COLOR_THEMES)) {
        db.createObjectStore(STORES.COLOR_THEMES, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.IMAGES)) {
        const imageStore = db.createObjectStore(STORES.IMAGES, {
          keyPath: 'id',
        });
        imageStore.createIndex('createdAt', 'createdAt');
      }
    },
  });

  return dbInstance;
};

export const closeDB = (): void => {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
};

export const templateDB = {
  async getAll(): Promise<Template[]> {
    const db = await initDB();
    return db.getAll(STORES.TEMPLATES);
  },

  async getById(id: string): Promise<Template | undefined> {
    const db = await initDB();
    return db.get(STORES.TEMPLATES, id);
  },

  async getEmergencyTemplates(): Promise<Template[]> {
    const db = await initDB();
    return db.getAllFromIndex(STORES.TEMPLATES, 'isEmergency', true);
  },

  async add(template: Template): Promise<string> {
    const db = await initDB();
    return db.add(STORES.TEMPLATES, template);
  },

  async update(template: Template): Promise<string> {
    const db = await initDB();
    return db.put(STORES.TEMPLATES, template);
  },

  async delete(id: string): Promise<void> {
    const db = await initDB();
    return db.delete(STORES.TEMPLATES, id);
  },

  async clear(): Promise<void> {
    const db = await initDB();
    return db.clear(STORES.TEMPLATES);
  },
};

export const projectDB = {
  async getAll(): Promise<Project[]> {
    const db = await initDB();
    return db.getAll(STORES.PROJECTS);
  },

  async getById(id: string): Promise<Project | undefined> {
    const db = await initDB();
    return db.get(STORES.PROJECTS, id);
  },

  async add(project: Project): Promise<string> {
    const db = await initDB();
    return db.add(STORES.PROJECTS, project);
  },

  async update(project: Project): Promise<string> {
    const db = await initDB();
    return db.put(STORES.PROJECTS, project);
  },

  async delete(id: string): Promise<void> {
    const db = await initDB();
    return db.delete(STORES.PROJECTS, id);
  },
};

export const colorThemeDB = {
  async getAll(): Promise<ColorTheme[]> {
    const db = await initDB();
    return db.getAll(STORES.COLOR_THEMES);
  },

  async getById(id: string): Promise<ColorTheme | undefined> {
    const db = await initDB();
    return db.get(STORES.COLOR_THEMES, id);
  },

  async add(theme: ColorTheme): Promise<string> {
    const db = await initDB();
    return db.add(STORES.COLOR_THEMES, theme);
  },

  async update(theme: ColorTheme): Promise<string> {
    const db = await initDB();
    return db.put(STORES.COLOR_THEMES, theme);
  },

  async delete(id: string): Promise<void> {
    const db = await initDB();
    return db.delete(STORES.COLOR_THEMES, id);
  },
};

export const imageDB = {
  async saveImage(id: string, dataUrl: string): Promise<string> {
    const db = await initDB();
    return db.put(STORES.IMAGES, {
      id,
      data: dataUrl,
      createdAt: Date.now(),
    });
  },

  async getImage(id: string): Promise<string | undefined> {
    const db = await initDB();
    const record = await db.get(STORES.IMAGES, id);
    return record?.data;
  },

  async delete(id: string): Promise<void> {
    const db = await initDB();
    return db.delete(STORES.IMAGES, id);
  },

  async clearOldImages(days: number = 7): Promise<void> {
    const db = await initDB();
    const cutoffDate = Date.now() - days * 24 * 60 * 60 * 1000;
    const images = await db.getAll(STORES.IMAGES);
    const oldImages = images.filter(img => img.createdAt < cutoffDate);
    
    for (const img of oldImages) {
      await db.delete(STORES.IMAGES, img.id);
    }
  },
};

export const defaultColorThemes: ColorTheme[] = [
  {
    id: 'theme-red-alert',
    name: '紧急红色',
    primary: '#e53935',
    secondary: '#ffcdd2',
    accent: '#b71c1c',
    background: '#ffffff',
    textPrimary: '#212121',
    textSecondary: '#757575',
  },
  {
    id: 'theme-orange-warm',
    name: '温暖橙色',
    primary: '#ff9800',
    secondary: '#ffe0b2',
    accent: '#e65100',
    background: '#ffffff',
    textPrimary: '#212121',
    textSecondary: '#757575',
  },
  {
    id: 'theme-blue-calm',
    name: '平静蓝色',
    primary: '#2196f3',
    secondary: '#bbdefb',
    accent: '#0d47a1',
    background: '#ffffff',
    textPrimary: '#212121',
    textSecondary: '#757575',
  },
  {
    id: 'theme-green-hope',
    name: '希望绿色',
    primary: '#4caf50',
    secondary: '#c8e6c9',
    accent: '#1b5e20',
    background: '#ffffff',
    textPrimary: '#212121',
    textSecondary: '#757575',
  },
  {
    id: 'theme-dark-professional',
    name: '专业深色',
    primary: '#424242',
    secondary: '#757575',
    accent: '#212121',
    background: '#fafafa',
    textPrimary: '#212121',
    textSecondary: '#757575',
  },
];

export const initDefaultData = async (): Promise<void> => {
  const existingThemes = await colorThemeDB.getAll();
  if (existingThemes.length === 0) {
    for (const theme of defaultColorThemes) {
      await colorThemeDB.add(theme);
    }
  }
};
