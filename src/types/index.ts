export type DiagramType = 'IDEF0' | 'DFD' | 'ERD';
export type LinkType = 'input' | 'control' | 'output' | 'mechanism' | 'output_to_input' | 'flow' | 'association';
export type NotationStatus = 'WORKING' | 'DRAFT' | 'RECOMMENDED' | 'PUBLICATION';

export interface DocumentMeta {
  author: string;
  project: string;
  date: string;
  rev?: string;
  type: DiagramType;
  title: string;
  node: string;
  notes?: string;
  status?: NotationStatus;
  reader?: string;
  number?: string;
  linkSpacing?: number;
  parallelOffset?: number;
}

export interface BlockData {
  id: string;
  name: string;
  number: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  cost?: number;
  time?: string;
  // ERD fields
  attributes?: ERDAttribute[];
  entityType?: 'entity' | 'external' | 'datastore';
}

export interface ERDAttribute {
  name: string;
  type: string;
  isPK?: boolean;
  isFK?: boolean;
  nullable?: boolean;
}

export interface LinkData {
  id: string;
  from: string;
  to: string;
  type: LinkType;
  label: string;
  fromPort?: number;
  toPort?: number;
  tunnel?: string[];
  cardinality?: '1:1' | '1:M' | 'M:M';
  fromSide?: 'left' | 'right' | 'top' | 'bottom'; // explicit exit face on source block
  toSide?: 'left' | 'right' | 'top' | 'bottom';   // explicit entry face on target block
  labelPos?: [number, number];    // manual label position override
  externalPt?: [number, number];  // manual external endpoint override
}

export interface DiagramDocument {
  document: DocumentMeta;
  blocks: BlockData[];
  links: LinkData[];
}

export interface HistoryEntry {
  document: DiagramDocument;
  timestamp: number;
}

export interface AnalysisResult {
  totalCost: number;
  totalTime: number;
  blocks: {
    id: string;
    name: string;
    cost: number;
    time: number;
    costPercent: number;
    timePercent: number;
  }[];
}
