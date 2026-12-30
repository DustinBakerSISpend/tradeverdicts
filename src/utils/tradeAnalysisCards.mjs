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
const abbreviation = /(?:\b(?:Jr|Sr|St|Mt|Mr|Mrs|Ms|Dr|Prof|vs|No|Nos|Inc|Ltd|Co|U\.S|U\.K|e\.g|i\.e)|\b(?:[A-Z]\.)*[A-Z])\.$/u;

export function readableProseParagraphs(value) {
  if (Array.isArray(value)) return value.flatMap(readableProseParagraphs);
  return String(value ?? '').split(/\r?\n\s*\r?\n/u).map(x => x.trim()).filter(Boolean).flatMap(block => {
    const words = countWords(block);
    if (words < 75 && block.length < 480) return [block];
    const sentences = [];
    for (const {segment} of sentenceSegmenter.segment(block)) {
      // ICU may treat suffixes, titles, or initials as complete sentences.
      if (sentences.length && abbreviation.test(sentences.at(-1).trimEnd())) {
        sentences[sentences.length - 1] += segment;
      } else {
        sentences.push(segment);
      }
    }
    // Contract and draft-pick conditions can contain a single enormous sentence.
    // Separate complete semicolon-delimited clauses while preserving the exact words.
    const units = sentences.flatMap(sentence => countWords(sentence) > 75
      ? sentence.split(/(?<=;|\),)\s+(?=\S)/u).map((part,i)=>i===0?part:' '+part) : [sentence]);
    if (units.length < 2) return [block];
    const target = Math.min(units.length, Math.max(2, Math.ceil(words / 65), block.length >= 850 ? 3 : 2));
    const cumulative = [0];
    for (const unit of units) cumulative.push(cumulative.at(-1) + countWords(unit));
    const ideal = cumulative.at(-1) / target;
    const cost = (a,b) => {
      const n = cumulative[b] - cumulative[a];
      return (n-ideal)**2 + (n < 18 ? 600 : 0) + 8 * Math.max(0,n-75)**2;
    };
    // Use all necessary paragraphs for exceptional long sections, not just three.
    const dp=Array.from({length:target+1},()=>Array(units.length+1).fill(Infinity));
    const prev=Array.from({length:target+1},()=>Array(units.length+1).fill(-1));
    dp[0][0]=0;
    for(let k=1;k<=target;k++)for(let end=k;end<=units.length;end++)for(let start=k-1;start<end;start++){
      const score=dp[k-1][start]+cost(start,end);
      if(score<dp[k][end]){dp[k][end]=score;prev[k][end]=start;}
    }
    const cuts=[];let at=units.length;
    for(let k=target;k>1;k--){at=prev[k][at];cuts.unshift(at);}
    const edges=[0,...cuts,units.length];
    return edges.slice(1).map((end,i)=>units.slice(edges[i],end).join('').trim());
  });
}

// Existing trade rendering still applies its dedicated reader-copy cleanup.
export function readableTradeParagraphs(value) {
  return readableProseParagraphs(cleanReaderCopy(value));
}
