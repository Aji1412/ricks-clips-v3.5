/**
 * TranscriptSync.js
 * Compiles Plain Script, SRT/VTT subtitles, or Whisper/ElevenLabs Word-Timestamp JSON
 * into Style Bible 1-3 word caption chunks + speaking syllable beats + optional BPM beat-snap.
 */

const PIVOT_REGEX = /^(you see|yet|but|then|so|suddenly|however|turns out)\b/i;

function parseTimecode(tc) {
  // Supports HH:MM:SS,mmm | HH:MM:SS.mmm | MM:SS.mmm
  const clean = tc.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parseFloat(clean) || 0;
}

function snapTimeToGrid(t, bpm, beatOffsetSec, subdivisions = 2) {
  const step = 60 / Math.max(40, bpm) / subdivisions;
  const rel = t - beatOffsetSec;
  return Math.max(0, Math.round(rel / step) * step + beatOffsetSec);
}

/**
 * Splits a list of word objects [{ word, start, end }] into 1-3 word Style Bible chunks.
 */
function groupWordsIntoChunks(words, maxWordsPerChunk = 3) {
  const chunks = [];
  let bucket = [];

  const flush = () => {
    if (!bucket.length) return;
    const text = bucket.map((w) => w.word).join(' ').trim();
    const start = bucket[0].start;
    const end = Math.max(start + 0.12, bucket[bucket.length - 1].end);
    chunks.push({
      start: Number(start.toFixed(3)),
      end: Number(end.toFixed(3)),
      text,
      isPivot: PIVOT_REGEX.test(text),
      wordCount: bucket.length,
    });
    bucket = [];
  };

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    bucket.push(w);
    const endsSentence = /[.!?…]$/.test(w.word);
    const endsClause = /[,;:—-]$/.test(w.word);
    const nextGap = i + 1 < words.length ? words[i + 1].start - w.end : 0;

    if (
      bucket.length >= maxWordsPerChunk ||
      endsSentence ||
      (endsClause && bucket.length >= 2) ||
      nextGap > 0.25
    ) {
      flush();
    }
  }
  flush();
  return chunks;
}

/**
 * Parses SRT or WebVTT text into Style Bible 1-3 word chunks.
 */
export function parseSRT(rawText, { maxWordsPerChunk = 3 } = {}) {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/^WEBVTT\s*\n*/i, '').trim();
  const blocks = normalized.split(/\n{2,}/);
  const words = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const tcIdx = lines.findIndex((l) => l.includes('-->'));
    if (tcIdx === -1) continue;

    const [startStr, endStr] = lines[tcIdx].split('-->');
    const start = parseTimecode(startStr);
    const end = parseTimecode(endStr.split(/\s+/)[0]);
    const text = lines
      .slice(tcIdx + 1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (!text) continue;

    const tokens = text.split(/\s+/).filter(Boolean);
    const totalWeight = tokens.reduce((sum, tk) => sum + Math.max(2, tk.length), 0);
    let cursor = start;
    const dur = Math.max(0.15, end - start);

    for (const tk of tokens) {
      const wDur = dur * (Math.max(2, tk.length) / totalWeight);
      words.push({ word: tk, start: cursor, end: cursor + wDur });
      cursor += wDur;
    }
  }

  return {
    format: 'srt',
    words,
    captions: groupWordsIntoChunks(words, maxWordsPerChunk),
  };
}

/**
 * Parses Whisper/OpenAI/ElevenLabs word-timestamp JSON.
 */
export function parseWordJSON(rawText, { maxWordsPerChunk = 3 } = {}) {
  const data = JSON.parse(rawText);
  let words = [];

  // Format A: ElevenLabs character alignment
  if (data && data.alignment && Array.isArray(data.alignment.characters)) {
    const chars = data.alignment.characters;
    const starts = data.alignment.character_start_times_seconds || [];
    const ends = data.alignment.character_end_times_seconds || [];
    let curWord = '';
    let wStart = null;
    let wEnd = 0;

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (/\s/.test(ch)) {
        if (curWord) {
          words.push({ word: curWord, start: wStart ?? 0, end: wEnd });
          curWord = '';
          wStart = null;
        }
      } else {
        if (wStart === null) wStart = starts[i] ?? wEnd;
        curWord += ch;
        wEnd = ends[i] ?? wStart + 0.08;
      }
    }
    if (curWord) words.push({ word: curWord, start: wStart ?? 0, end: wEnd });
  } else {
    // Format B: Array of { word/text, start, end } or { words: [...] } or { segments: [...] }
    let list = Array.isArray(data) ? data : data.words || [];
    if (!list.length && Array.isArray(data.segments)) {
      list = data.segments.flatMap((seg) => seg.words || [{ word: seg.text, start: seg.start, end: seg.end }]);
    }
    words = list
      .map((item) => ({
        word: String(item.word ?? item.text ?? '').trim(),
        start: Number(item.start ?? item.startSec ?? 0),
        end: Number(item.end ?? item.endSec ?? Number(item.start ?? 0) + 0.25),
      }))
      .filter((w) => w.word.length > 0);
  }

  return {
    format: 'json',
    words,
    captions: groupWordsIntoChunks(words, maxWordsPerChunk),
  };
}

/**
 * Compiles plain script text into 1-3 word captions using Style Bible pacing (default 185 WPM).
 * Optionally stretches to fit a real uploaded voiceover duration or snaps boundaries to BPM beats.
 */
export function compilePlainScript(
  rawText,
  {
    wpm = 185,
    maxWordsPerChunk = 3,
    startOffsetSec = 0,
    targetDurationSec = null,
    snapToBeat = false,
    bpm = 120,
    beatOffsetSec = 0,
  } = {}
) {
  const tokens = rawText
    .replace(/\r\n/g, ' ')
    .replace(/\n+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!tokens.length) {
    return { format: 'script', words: [], captions: [], totalDuration: 0 };
  }

  const baseSecPerWord = 60 / Math.max(90, Math.min(260, wpm));
  const words = [];
  let cursor = startOffsetSec;

  for (const tk of tokens) {
    // Weight slightly by word length so short words ('a', 'in') move briskly
    const lengthFactor = Math.max(0.62, Math.min(1.55, tk.length / 4.8));
    const dur = baseSecPerWord * lengthFactor;
    const start = cursor;
    const end = cursor + dur;
    words.push({ word: tk, start, end });

    // Micro-pauses on punctuation matching Style Bible rhythm
    let pause = 0.02;
    if (/[.!?…]$/.test(tk)) pause = 0.26;
    else if (/[,;:—-]$/.test(tk)) pause = 0.13;
    cursor = end + pause;
  }

  // Fit tightly to uploaded voiceover duration if provided
  const rawDur = Math.max(0.2, cursor - startOffsetSec);
  if (targetDurationSec && targetDurationSec > 0.5) {
    const scale = targetDurationSec / rawDur;
    for (const w of words) {
      w.start = startOffsetSec + (w.start - startOffsetSec) * scale;
      w.end = startOffsetSec + (w.end - startOffsetSec) * scale;
    }
  }

  let captions = groupWordsIntoChunks(words, maxWordsPerChunk);

  if (snapToBeat && bpm > 40) {
    captions = captions.map((c, idx) => {
      const snappedStart = snapTimeToGrid(c.start, bpm, beatOffsetSec, 2);
      const nextRawStart = idx + 1 < captions.length ? captions[idx + 1].start : c.end;
      const snappedEnd = Math.max(
        snappedStart + 0.18,
        snapTimeToGrid(nextRawStart, bpm, beatOffsetSec, 2)
      );
      return {
        ...c,
        start: Number(snappedStart.toFixed(3)),
        end: Number(snappedEnd.toFixed(3)),
      };
    });
  }

  const totalDuration = captions.length ? captions[captions.length - 1].end : 0;
  return { format: 'script', words, captions, totalDuration };
}

/**
 * Smart entrypoint: auto-detects JSON word timestamps, SRT/VTT, or plain script text.
 */
export function autoCompileTranscript(rawText, options = {}) {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return { format: 'empty', words: [], captions: [], totalDuration: 0 };

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const res = parseWordJSON(trimmed, options);
      if (res.captions.length) {
        return {
          ...res,
          totalDuration: res.captions[res.captions.length - 1].end,
        };
      }
    } catch (_) {
      // Fall through to plain script
    }
  }

  if (trimmed.includes('-->')) {
    const res = parseSRT(trimmed, options);
    if (res.captions.length) {
      return {
        ...res,
        totalDuration: res.captions[res.captions.length - 1].end,
      };
    }
  }

  return compilePlainScript(trimmed, options);
}
