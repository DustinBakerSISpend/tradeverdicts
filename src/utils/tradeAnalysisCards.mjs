import { cleanReaderCopy, cleanReaderHeading } from './readerCopy.mjs';
// Presentation only. Preserve every original heading, paragraph and order.
const verdictHeading = heading => /^(?:final verdict|verdict|final assessment|overall verdict|final judgment|the verdict)\s*:?$/iu.test(String(heading || '').trim());

export function splitNflAnalysis(value) {
  return String(value || '').split(/\r?\n\s*\r?\n/).map(block => block.trim()).filter(Boolean).flatMap(block => {
    const lines = block.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const first = lines[0] || '';
    const heading = first.length <= 140 && !/[.!?]$/.test(first);
    if (heading && lines.length > 1) return [{type:'heading',text:cleanReaderHeading(first)},{type:'paragraph',text:lines.slice(1).join(' ')}];
    return [{type:heading?'heading':'paragraph',text:heading?cleanReaderHeading(lines.join(' ')):lines.join(' ')}];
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

/** Split oversized prose at complete sentence boundaries; never edit copy or create new cards. */
const sentenceSegmenter = new Intl.Segmenter('en-US', { granularity: 'sentence' });
const countWords = value => value.trim().split(/\s+/u).filter(Boolean).length;
const abbreviation = /(?:\b(?:Jr|Sr|St|Mt|Mr|Mrs|Ms|Dr|Prof|vs|No|Nos|Inc|Ltd|Co|U\.S|U\.K|e\.g|i\.e)|(?:\b[A-Z]\.)*[A-Z])\.$/u;

export function readableTradeParagraphs(value) {
  return cleanReaderCopy(value).split(/\r?\n\s*\r?\n/u).map(x => x.trim()).filter(Boolean).flatMap(block => {
    const words = countWords(block);
    if (words < 95 && block.length < 620) return [block];
    const sentences = [];
    for (const {segment} of sentenceSegmenter.segment(block)) {
      // ICU may treat suffixes, titles, or initials as complete sentences.
      if (sentences.length && abbreviation.test(sentences.at(-1).trimEnd())) {
        sentences[sentences.length - 1] += segment;
      } else {
        sentences.push(segment);
      }
    }
    if (sentences.length < 2) return [block];
    const target = (words >= 170 || block.length >= 1050) && sentences.length >= 3 ? 3 : 2;
    const cumulative = [0];
    for (const s of sentences) cumulative.push(cumulative.at(-1) + countWords(s));
    const ideal = cumulative.at(-1) / target;
    // Select balanced contiguous sentence groups; favor useful paragraph lengths over tiny tails.
    const cost = (a,b) => {
      const n = cumulative[b] - cumulative[a];
      return (n-ideal)**2 + (n < 20 ? 900 : 0);
    };
    let best = Infinity, cuts = [];
    for(let i=1;i<sentences.length;i++) {
      if (target === 2) {
        const score=cost(0,i)+cost(i,sentences.length);
        if(score<best){best=score;cuts=[i];}
      } else {
        for(let j=i+1;j<sentences.length;j++) {
          const score=cost(0,i)+cost(i,j)+cost(j,sentences.length);
          if(score<best){best=score;cuts=[i,j];}
        }
      }
    }
    const edges=[0,...cuts,sentences.length];
    return edges.slice(1).map((end,i)=>sentences.slice(edges[i],end).join('').trim());
  });
}
