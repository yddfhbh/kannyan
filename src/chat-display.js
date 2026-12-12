// Presentation only: call after citation and claim verification. Preserve
// clickable links in answer prose; suppress Discord previews only for source
// URLs, which remain clickable when wrapped in angle brackets.
export function formatChatDisplayAnswer(answer) {
  const lines = String(answer ?? '').split('\n');
  const displayed = [];
  let inCodeFence = false;
  let inSourceSection = false;
  let sourceEntryCount = 0;

  for (const line of lines) {
    if (/^\s*(?:\x60{3,}|~~~)/.test(line)) {
      displayed.push(line);
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) {
      displayed.push(line);
      continue;
    }

    if (isSourceHeading(line)) {
      inSourceSection = true;
      sourceEntryCount = 0;
      displayed.push(suppressSourceUrlPreviews(line));
      if (hasHttpUrl(line)) sourceEntryCount++;
      continue;
    }

    if (inSourceSection) {
      if (!line.trim()) {
        displayed.push(line);
        if (sourceEntryCount > 0) inSourceSection = false;
        continue;
      }
      if (/^\s*#{1,6}\s+/.test(line)) {
        inSourceSection = false;
      } else if (isSourceEntry(line)) {
        displayed.push(suppressSourceUrlPreviews(line));
        sourceEntryCount++;
        continue;
      } else {
        inSourceSection = false;
      }
    }

    displayed.push(isStandaloneSourceUrlLine(line)
      ? suppressSourceUrlPreviews(line)
      : line);
  }

  const text = displayed.map(line => line.trimEnd()).join('\n')
    .replace(/\n{3,}/g, '\n\n').trim();
  return text || '확인한 자료를 찾지 못했다냥.';
}

function normalizeSourceHeading(line) {
  return String(line ?? '').trim()
    .replace(/^#{1,6}\s*/, '')
    .replace(/^\*\*(.*?)\*\*/, '$1')
    .trim();
}

function isSourceHeading(line) {
  const heading = normalizeSourceHeading(line);
  return /^(?:출처(?:\s*(?:목록|자료|링크|URL))?|참고(?:\s*(?:자료|링크))?|공식\s*(?:출처|원문)|원문\s*(?:자료|링크)|sources?|references?)(?:\s*[:：].*)?$/i.test(heading);
}

function hasHttpUrl(line) {
  return /https?:\/\//i.test(String(line ?? ''));
}

function isSourceEntry(line) {
  return hasHttpUrl(line)
    || /^\s*(?:[-*•]\s+|\d+[.)]\s+|\[\d+\]\s+)/.test(line);
}

function isStandaloneSourceUrlLine(line) {
  const text = String(line ?? '').trim();
  return /^(?:<)?https?:\/\/\S+(?:>)?$/i.test(text)
    || /^(?:URL|출처\s*URL|공식\s*원문\s*URL|원문\s*URL|링크)\s*[:：]\s*(?:<)?https?:\/\//i.test(text)
    || (/^\s*(?:[-*•]\s+|\d+[.)]\s+|\[\d+\]\s+)/.test(line) && hasHttpUrl(line));
}

function countCharacter(text, character) {
  return [...String(text)].filter(value => value === character).length;
}

function isInsideInlineCode(line, index) {
  const before = String(line).slice(0, index);
  const ticks = before.match(/(?<!\\)\x60/g) ?? [];
  return ticks.length % 2 === 1;
}

function suppressSourceUrlPreviews(line) {
  const text = String(line ?? '');
  const pattern = /https?:\/\/[^\s<>"'\x60]+/gi;
  let result = '';
  let cursor = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index;
    const before = text.slice(0, start);
    if (before.endsWith('<') || /\]\(\s*$/.test(before) || isInsideInlineCode(text, start)) {
      continue;
    }

    let url = match[0];
    let suffix = '';
    while (/[.,;!?。！？，；…]$/.test(url)) {
      suffix = url.slice(-1) + suffix;
      url = url.slice(0, -1);
    }
    while (url.endsWith(')') && countCharacter(url, ')') > countCharacter(url, '(')) {
      suffix = ')' + suffix;
      url = url.slice(0, -1);
    }
    if (!url) continue;

    result += text.slice(cursor, start) + '<' + url + '>' + suffix;
    cursor = start + match[0].length;
  }

  return result ? result + text.slice(cursor) : text;
}
