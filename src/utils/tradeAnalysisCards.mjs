// Presentation only. Preserve every original heading, paragraph and order.
const verdictHeading = heading => /^(?:final verdict|verdict|final assessment|overall verdict|final judgment|the verdict)\s*:?$/iu.test(String(heading || '').trim());

export function splitNflAnalysis(value) {
  return String(value || '').split(/\r?\n\s*\r?\n/).map(block => block.trim()).filter(Boolean).flatMap(block => {
    const lines = block.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const first = lines[0] || '';
    const heading = first.length <= 140 && !/[.!?]$/.test(first);
    if (heading && lines.length > 1) return [{type:'heading',text:first},{type:'paragraph',text:lines.slice(1).join(' ')}];
    return [{type:heading?'heading':'paragraph',text:lines.join(' ')}];
  });
}

// Unheaded prose keeps its existing paragraph boundaries; headed sections
// retain every paragraph in the same card. A heading is never fabricated.
export function groupAnalysisBlocks(blocks = []) {
  const cards = [];
  for (const block of blocks) {
    if (block.type === 'heading') {
      cards.push({heading:'',blocks:[block],verdict:verdictHeading(block.text)});
    } else {
      const last = cards.at(-1);
      if (last?.blocks[0]?.type === 'heading') last.blocks.push(block);
      else cards.push({heading:'',blocks:[block],verdict:false});
    }
  }
  return cards;
}

export function groupNbaAnalysisSections(sections = []) {
  return sections.flatMap(section => {
    if (section.heading) return [{...section,verdict:verdictHeading(section.heading)}];
    return groupAnalysisBlocks(section.blocks);
  });
}
