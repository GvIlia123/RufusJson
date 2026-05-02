import { BlockData, LinkData, LinkType } from '../types';
import { parseTimeToMinutes } from './layout';
import { AnalysisResult } from '../types';

/**
 * Validate IDEF0 rules: every block must have at least one input or control.
 * Returns a set of block IDs that violate the rule.
 */
export function validateIDEF0(blocks: BlockData[], links: LinkData[]): Set<string> {
  const violations = new Set<string>();
  for (const block of blocks) {
    const hasInputOrControl = links.some(
      (l) =>
        l.to === block.id &&
        (l.type === 'input' || l.type === 'control' || l.type === 'output_to_input')
    );
    if (!hasInputOrControl) {
      violations.add(block.id);
    }
  }
  return violations;
}

/**
 * Compute ABC (cost/time) analysis.
 */
export function computeAnalysis(blocks: BlockData[]): AnalysisResult {
  const totalCost = blocks.reduce((s, b) => s + (b.cost ?? 0), 0);
  const totalTime = blocks.reduce((s, b) => s + parseTimeToMinutes(b.time), 0);

  const blockResults = blocks.map((b) => ({
    id: b.id,
    name: b.name,
    cost: b.cost ?? 0,
    time: parseTimeToMinutes(b.time),
    costPercent: totalCost > 0 ? ((b.cost ?? 0) / totalCost) * 100 : 0,
    timePercent: totalTime > 0 ? (parseTimeToMinutes(b.time) / totalTime) * 100 : 0,
  }));

  return { totalCost, totalTime, blocks: blockResults };
}

/**
 * Determines which IDEF0 side an arrow is on based on its type.
 */
export function getLinkSideLabel(type: LinkType): string {
  switch (type) {
    case 'input': return 'Input (I)';
    case 'control': return 'Control (C)';
    case 'output': return 'Output (O)';
    case 'mechanism': return 'Mechanism (M)';
    case 'output_to_input': return 'Output→Input';
    default: return type;
  }
}
