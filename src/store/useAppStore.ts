import { create } from 'zustand';
import { DiagramDocument, HistoryEntry } from '../types';
import { DEFAULT_DOCUMENT } from '../utils/defaults';

const MAX_HISTORY = 50;

interface AppState {
  document: DiagramDocument;
  jsonText: string;
  jsonError: string | null;
  selectedIds: string[];
  showAnalysis: boolean;
  showDocumentForm: boolean;

  // History
  history: HistoryEntry[];
  historyIndex: number;

  // Actions
  setDocument: (doc: DiagramDocument, pushHistory?: boolean) => void;
  setJsonText: (text: string) => void;
  setJsonError: (error: string | null) => void;
  setSelectedIds: (ids: string[]) => void;
  toggleAnalysis: () => void;
  toggleDocumentForm: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

const pushHistory = (state: AppState, doc: DiagramDocument): Partial<AppState> => {
  const newEntry: HistoryEntry = { document: doc, timestamp: Date.now() };
  const newHistory = [...state.history.slice(0, state.historyIndex + 1), newEntry];
  const trimmed = newHistory.slice(-MAX_HISTORY);
  return {
    history: trimmed,
    historyIndex: trimmed.length - 1,
  };
};

export const useAppStore = create<AppState>((set, get) => ({
  document: DEFAULT_DOCUMENT,
  jsonText: JSON.stringify(DEFAULT_DOCUMENT, null, 2),
  jsonError: null,
  selectedIds: [],
  showAnalysis: false,
  showDocumentForm: false,
  history: [{ document: DEFAULT_DOCUMENT, timestamp: Date.now() }],
  historyIndex: 0,

  setDocument: (doc, push = true) => {
    const text = JSON.stringify(doc, null, 2);
    set((state) => ({
      document: doc,
      jsonText: text,
      jsonError: null,
      ...(push ? pushHistory(state, doc) : {}),
    }));
  },

  setJsonText: (text) => {
    set({ jsonText: text });
    try {
      const parsed = JSON.parse(text) as DiagramDocument;
      if (!parsed.document || !parsed.blocks || !parsed.links) {
        set({ jsonError: 'JSON должен содержать поля: document, blocks, links' });
        return;
      }
      set((state) => ({
        document: parsed,
        jsonError: null,
        ...pushHistory(state, parsed),
      }));
    } catch (e: unknown) {
      set({ jsonError: e instanceof Error ? e.message : 'Ошибка парсинга JSON' });
    }
  },

  setJsonError: (error) => set({ jsonError: error }),
  setSelectedIds: (ids) => set({ selectedIds: ids }),
  toggleAnalysis: () => set((s) => ({ showAnalysis: !s.showAnalysis })),
  toggleDocumentForm: () => set((s) => ({ showDocumentForm: !s.showDocumentForm })),

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex <= 0) return;
    const newIndex = historyIndex - 1;
    const doc = history[newIndex].document;
    set({
      historyIndex: newIndex,
      document: doc,
      jsonText: JSON.stringify(doc, null, 2),
      jsonError: null,
    });
  },

  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex >= history.length - 1) return;
    const newIndex = historyIndex + 1;
    const doc = history[newIndex].document;
    set({
      historyIndex: newIndex,
      document: doc,
      jsonText: JSON.stringify(doc, null, 2),
      jsonError: null,
    });
  },

  canUndo: () => get().historyIndex > 0,
  canRedo: () => get().historyIndex < get().history.length - 1,
}));
